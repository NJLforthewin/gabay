#include <TinyGPSPlus.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <WiFiClientSecure.h> // REQUIRED for Render (HTTPS)
#include <HardwareSerial.h>
#include <time.h>
#include <sntp.h>

// ================= CREDENTIALS & CONFIG =================
const char* ssid = "You";             
const char* password = "123456789";   
// Render requires HTTPS
const char* serverUrl = "https://gabay-backend.onrender.com"; 

// *** SMS CONFIGURATION ***
const String PHONE_NUMBER = "+639610778738"; 

// Device Config
const int DEVICE_ID = 118;
const char* DEVICE_SERIAL = "050";

// ================= BATTERY MONITORING CONFIG =================
const int BATTERY_PIN = A3;           // ADC pin for battery voltage (ESP32 A3 = GPIO39)
const float MAX_VOLTAGE = 4.2;        // 4.2V for fully charged Li-ion
const float MIN_VOLTAGE = 3.0;        // 3.0V for battery critical
const int ADC_MAX = 4095;             // 12-bit ADC on ESP32
const unsigned long BATTERY_INTERVAL = 300000;  // Send battery every 5 minutes (300000ms)
const float BATTERY_CALIBRATION = 60.0;  // ⚠️ CALIBRATION MULTIPLIER: Adjusted for actual voltage divider
                                          // Battery shows ADC=45 as 0.07V but actual is ~4.2V
                                          // Multiplier: 4.2 / 0.07 = 60
const unsigned long HEALTH_INTERVAL = 30000;    // Send health every 30 seconds

// ================= GLOBAL SHARED VARIABLES =================
volatile long sharedDistance = 0;
volatile int sharedLDR = 0;
volatile bool gpsValid = false;
volatile unsigned long lastGPSValidTime = 0;
volatile double sharedLat = 0.0;
volatile double sharedLng = 0.0;
volatile double sharedAlt = 0.0;
volatile double sharedSpeed = 0.0;
volatile double sharedHeading = 0.0;
volatile double sharedHdop = 0.0;

// [FIX] MOVED TO GLOBAL SCOPE SO sendPanicSMS CAN SEE IT
String accessToken = ""; 

// ================= PIN DEFINITIONS & OBJECTS =================
TinyGPSPlus gps;
HardwareSerial gpsSerial(2); 
HardwareSerial sim800(1);    

const int SIM800_RX_PIN = 26; 
const int SIM800_TX_PIN = 27; 
const int BUTTON_PIN = 4;     
const int trigPin = 5;
const int echoPin = 18;
const int buzzerPin = 19;
const int LDR_PIN = 35;      
const int LED_PIN = 13;      

int LDR_THRESHOLD = 2000; 
const int LDR_CHANGE_THRESHOLD = 100;
const float DISTANCE_CHANGE_THRESHOLD = 5.0;

bool lastButtonState = HIGH;
unsigned long lastDebounceTime = 0;
unsigned long debounceDelay = 50;

TaskHandle_t NetworkTask;

// Function Declarations
void networkLoop(void * pvParameters);
long readUltrasonicCM();
void buzzAccordingToDistance(long distance);
void checkPanicButton();
void sendPanicSMS();
void setupTimeSync();
String getISO8601Timestamp();
int readBatteryLevel();
void sendBatteryStatus();
void sendDeviceHealth();

// ================= TIME FUNCTIONS =================
void setupTimeSync() {
  Serial.println("[TIME] Syncing time from NTP server...");
  configTime(8 * 3600, 0, "pool.ntp.org");
  time_t now = time(nullptr);
  int attempts = 0;
  while (now < 24 * 3600 && attempts++ < 20) {
    delay(500);
    now = time(nullptr);
    Serial.print(".");
  }
  Serial.println();
}

String getISO8601Timestamp() {
  time_t now = time(nullptr);
  struct tm* timeinfo = localtime(&now);
  char buffer[30];
  strftime(buffer, sizeof(buffer), "%Y-%m-%dT%H:%M:%SZ", timeinfo);
  return String(buffer);
}

// ================= BATTERY MONITORING =================
/**
 * Read battery level from ADC pin
 * Returns: 0-100% battery percentage
 * 
 * Formula:
 * 1. Read ADC value (0-4095 for 12-bit)
 * 2. Convert to voltage (assuming voltage divider: actual_voltage = adc_reading / 4095 * 3.3 * 2)
 * 3. Map voltage (3.0V = 0%, 4.2V = 100%)
 * 4. Clamp to 0-100%
 */
int readBatteryLevel() {
  int adcValue = analogRead(BATTERY_PIN);
  
  // Convert ADC reading to voltage
  // ESP32 ADC reads 0-4095 for 0-3.3V
  // If using voltage divider (R1=10k, R2=10k), multiply by 2 to get actual battery voltage
  float voltage = (adcValue / (float)ADC_MAX) * 3.3 * 2.0 * BATTERY_CALIBRATION;
  
  // Debug: Print raw values (comment out after tuning)
  Serial.printf("[BATTERY-DEBUG] ADC=%d, Voltage=%.2fV\n", adcValue, voltage);
  
  // Clamp voltage to valid range
  if (voltage > MAX_VOLTAGE) voltage = MAX_VOLTAGE;
  if (voltage < MIN_VOLTAGE) voltage = MIN_VOLTAGE;
  
  // Convert voltage to percentage
  float percentage = ((voltage - MIN_VOLTAGE) / (MAX_VOLTAGE - MIN_VOLTAGE)) * 100.0;
  
  // Ensure result is within 0-100%
  if (percentage > 100) percentage = 100;
  if (percentage < 0) percentage = 0;
  
  return (int)percentage;
}

/**
 * Send battery status to backend
 * Called every 5 minutes
 * Endpoint: POST /api/devices/battery-status
 */
void sendBatteryStatus() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[BATTERY] WiFi not connected - skipping");
    return;
  }
  
  int batteryLevel = readBatteryLevel();
  bool isCharging = false;  // TODO: Add charging detection pin if available
  
  WiFiClientSecure client;
  client.setInsecure();
  HTTPClient http;
  http.begin(client, String(serverUrl) + "/api/devices/battery-status");
  http.addHeader("Content-Type", "application/json");
  
  StaticJsonDocument<200> doc;
  doc["device_id"] = DEVICE_ID;
  doc["serial_number"] = DEVICE_SERIAL;
  doc["battery_level"] = batteryLevel;
  doc["is_charging"] = isCharging;
  doc["timestamp"] = getISO8601Timestamp();
  
  String body;
  serializeJson(doc, body);
  
  int code = http.POST(body);
  if (code == 200 || code == 201) {
    Serial.print("[BATTERY] ✓ Status sent: ");
    Serial.print(batteryLevel);
    Serial.println("%");
  } else {
    Serial.print("[BATTERY] ✗ Send failed (HTTP ");
    Serial.print(code);
    Serial.println(")");
  }
  
  http.end();
}

// ================= DEVICE HEALTH HEARTBEAT =================
/**
 * Send device health status to backend
 * Called every 30 seconds
 * Endpoint: POST /api/devices/health
 * 
 * Sends:
 * - WiFi RSSI (signal strength in dBm)
 * - GPS satellite count
 * - Device uptime
 * - Free RAM
 */
void sendDeviceHealth() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[HEALTH] WiFi not connected - skipping");
    return;
  }
  
  WiFiClientSecure client;
  client.setInsecure();
  HTTPClient http;
  http.begin(client, String(serverUrl) + "/api/devices/health");
  http.addHeader("Content-Type", "application/json");
  
  StaticJsonDocument<250> doc;
  doc["device_id"] = DEVICE_ID;
  doc["serial_number"] = DEVICE_SERIAL;
  doc["wifi_rssi"] = WiFi.RSSI();                // WiFi signal strength (-30 excellent to -90 poor)
  doc["gps_satellites"] = gps.satellites.value(); // GPS satellite count
  doc["free_ram"] = ESP.getFreeHeap();            // Free RAM in bytes
  doc["uptime_seconds"] = millis() / 1000;        // Device uptime in seconds
  doc["timestamp"] = getISO8601Timestamp();
  
  String body;
  serializeJson(doc, body);
  
  int code = http.POST(body);
  if (code == 200 || code == 201) {
    Serial.print("[HEALTH] ✓ Heartbeat sent | WiFi: ");
    Serial.print(WiFi.RSSI());
    Serial.print(" dBm | GPS: ");
    Serial.print(gps.satellites.value());
    Serial.println(" sats");
  } else {
    Serial.print("[HEALTH] ✗ Send failed (HTTP ");
    Serial.print(code);
    Serial.println(")");
  }
  
  http.end();
}

// ================= SETUP =================
void setup() {
  Serial.begin(115200);
  gpsSerial.begin(9600, SERIAL_8N1, 16, 17);
  sim800.begin(9600, SERIAL_8N1, SIM800_RX_PIN, SIM800_TX_PIN);

  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
  pinMode(buzzerPin, OUTPUT);
  pinMode(LED_PIN, OUTPUT);

  analogReadResolution(12);       
  analogSetAttenuation(ADC_11db);

  Serial.println("----------------------------------");
  Serial.println(" GABAY SYSTEM: PRODUCTION (RENDER)");
  Serial.println(" Core 1: Sensors & SMS");
  Serial.println(" Core 0: HTTPS & Backend");
  Serial.println("----------------------------------");

  Serial.println("[SIM] Waking up module...");
  sim800.println("AT");
  delay(100);
  sim800.println("AT+CMGF=1"); 

  xTaskCreatePinnedToCore(networkLoop, "NetworkTask", 10000, NULL, 1, &NetworkTask, 0);            
}

// ================= MAIN LOOP =================
void loop() {
  checkPanicButton();
  
  long distance = readUltrasonicCM();
  sharedDistance = distance;
  buzzAccordingToDistance(distance);
  
  int ldrValue = analogRead(LDR_PIN);
  sharedLDR = ldrValue;
  if (ldrValue < LDR_THRESHOLD) digitalWrite(LED_PIN, HIGH);
  else digitalWrite(LED_PIN, LOW);

  while (gpsSerial.available() > 0) {
    if (gps.encode(gpsSerial.read())) {
      if (gps.location.isValid()) {
        lastGPSValidTime = millis();
        gpsValid = true;
        sharedLat = gps.location.lat();
        sharedLng = gps.location.lng();
        sharedAlt = gps.altitude.meters();
        sharedSpeed = gps.speed.kmph();
        sharedHeading = gps.course.deg();
        sharedHdop = gps.hdop.value();
      }
    }
  }
  delay(20);
}

// ================= SMS & PANIC LOGIC =================
void checkPanicButton() {
  int reading = digitalRead(BUTTON_PIN);
  if (reading != lastButtonState) {
    lastDebounceTime = millis();
  }
  if ((millis() - lastDebounceTime) > debounceDelay) {
    if (reading == LOW) {
      Serial.println("\n[BUTTON] !!! PANIC BUTTON PRESSED !!!");
      tone(buzzerPin, 2000);
      delay(200);
      noTone(buzzerPin);
      sendPanicSMS();
      delay(2000); 
    }
  }
  lastButtonState = reading;
}

void sendPanicSMS() {
  Serial.println("[SMS] Sending Emergency Message...");
  sim800.println("AT+CMGF=1"); 
  delay(200);
  sim800.print("AT+CMGS=\"");
  sim800.print(PHONE_NUMBER);
  sim800.println("\""); 
  delay(200);
  
  String msg = "EMERGENCY! Panic Button Pressed.\n";
  if (gpsValid) {
    msg += "Map: https://maps.google.com/?q=";
    msg += String(sharedLat, 6); msg += ","; msg += String(sharedLng, 6);
  } else {
    msg += "GPS Searching... (Location not fixed)";
  }
  sim800.print(msg); 
  delay(200);
  sim800.write(26);
  Serial.println("[SMS] Command Sent to SIM800.");

  // [API SEND]
  if(WiFi.status() == WL_CONNECTED) {
    WiFiClientSecure client; // MUST USE SECURE CLIENT
    client.setInsecure();    // IGNORE CERTIFICATES
    HTTPClient http;
    
    // Check if token exists before sending
    if (accessToken == "") {
      Serial.println("[NET] Cannot send Emergency: No Access Token yet.");
      return;
    }

    http.begin(client, String(serverUrl) + "/api/activity");
    http.addHeader("Content-Type", "application/json");
    http.addHeader("Authorization", "Bearer " + accessToken); 
    
    StaticJsonDocument<300> doc;
    doc["device_id"] = DEVICE_ID;
    doc["event_type"] = "panic_button";
    JsonObject pl = doc.createNestedObject("payload");
    pl["latitude"] = sharedLat;
    pl["longitude"] = sharedLng;
    pl["gps_valid"] = gpsValid;
    pl["timestamp"] = getISO8601Timestamp();
    pl["message"] = "Panic button activated";
    
    String body;
    serializeJson(doc, body);
    int code = http.POST(body);
    if(code == 200 || code == 201) Serial.println("[NET] Emergency Event Sent");
    else { Serial.print("[NET] Emergency Send Error: "); Serial.println(code); }
    
    http.end();
  } else {
    Serial.println("[NET] WiFi disconnected - Emergency not sent to server");
  }
}

// ================= NETWORK LOOP =================
void networkLoop(void * pvParameters) {
  unsigned long lastLocationSend = 0;
  unsigned long lastObstacleSend = 0;
  unsigned long lastNightSend = 0;
  unsigned long lastBatterySend = 0;    // Battery send timer
  unsigned long lastHealthSend = 0;     // Health heartbeat timer
  float lastReportedDist = 0;
  String lastNightState = "";
  int lastReportedLDR = 0;

  Serial.print("[NET] Connecting to Wi-Fi: "); Serial.println(ssid);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\n[NET] ✓ Wi-Fi Connected!");
  setupTimeSync();

  // LOGIN LOOP
  while(accessToken == "") {
    Serial.println("[NET] Fetching Token (Render might sleep)...");
    
    WiFiClientSecure client; // SECURE
    client.setInsecure();    // SECURE
    client.setTimeout(120);  // Long timeout for Render Wakeup
    HTTPClient http;
    
    if(http.begin(client, String(serverUrl) + "/api/devices/auth")) {
      http.addHeader("Content-Type", "application/json");
      StaticJsonDocument<128> authDoc;
      authDoc["device_id"] = DEVICE_ID;
      authDoc["serial_number"] = DEVICE_SERIAL;
      String payload;
      serializeJson(authDoc, payload);
      
      int code = http.POST(payload);
      if(code == 200) {
        StaticJsonDocument<512> resp;
        deserializeJson(resp, http.getString());
        accessToken = resp["accessToken"].as<String>();
        Serial.println("[NET] ✓ Token Acquired!");
      } else {
        Serial.print("[NET] ✗ Login Failed: "); Serial.println(code);
        Serial.println(http.getString()); 
        delay(5000);
      }
      http.end();
    } else {
      Serial.println("[NET] ✗ Connection Failed");
      delay(5000);
    }
  }

  // MAIN NETWORK LOOP
  for(;;) {
    if(WiFi.status() != WL_CONNECTED) {
      WiFi.begin(ssid, password);
      delay(1000);
      continue;
    }

    unsigned long currentMillis = millis();
    unsigned long timeSinceLastGPS = currentMillis - lastGPSValidTime;
    bool recentGPS = gpsValid && (timeSinceLastGPS < 30000);

    // ===== SEND BATTERY STATUS (every 5 minutes) =====
    if (currentMillis - lastBatterySend > BATTERY_INTERVAL) {
      sendBatteryStatus();
      lastBatterySend = currentMillis;
    }

    // ===== SEND DEVICE HEALTH HEARTBEAT (every 30 seconds) =====
    if (currentMillis - lastHealthSend > HEALTH_INTERVAL) {
      sendDeviceHealth();
      lastHealthSend = currentMillis;
    }

    // LOCATION SEND
    if (currentMillis - lastLocationSend > 5000) {
      if (recentGPS) {
        WiFiClientSecure client;
        client.setInsecure();
        HTTPClient http;
        http.begin(client, String(serverUrl) + "/api/location");
        http.addHeader("Content-Type", "application/json");
        http.addHeader("Authorization", "Bearer " + accessToken);
        
        StaticJsonDocument<256> doc;
        doc["device_id"] = DEVICE_ID;
        doc["latitude"] = sharedLat;
        doc["longitude"] = sharedLng;
        doc["altitude"] = sharedAlt;
        doc["speed"] = sharedSpeed;
        doc["heading"] = sharedHeading;
        doc["accuracy"] = sharedHdop;
        
        String body;
        serializeJson(doc, body);
        int code = http.POST(body);
        if(code == 200 || code == 201) Serial.println("[NET] Location Sent");
        else { Serial.print("[NET] Location Error: "); Serial.println(code); }
        http.end();
      }
      lastLocationSend = currentMillis;
    }

    // OBSTACLE SEND
    long currentDist = sharedDistance;
    if (currentDist > 2 && currentDist < 400) {
      if (currentMillis - lastObstacleSend > 1000 && 
          abs(currentDist - lastReportedDist) > DISTANCE_CHANGE_THRESHOLD) {
        WiFiClientSecure client;
        client.setInsecure();
        HTTPClient http;
        http.begin(client, String(serverUrl) + "/api/activity");
        http.addHeader("Content-Type", "application/json");
        http.addHeader("Authorization", "Bearer " + accessToken);

        StaticJsonDocument<300> doc;
        doc["device_id"] = DEVICE_ID;
        doc["event_type"] = "obstacle";
        JsonObject pl = doc.createNestedObject("payload");
        pl["distance"] = currentDist;
        pl["direction"] = (currentDist < 30) ? "front" : "back";
        pl["severity"] = (currentDist < 20) ? "critical" : "normal";
        pl["timestamp"] = getISO8601Timestamp();
        
        String body;
        serializeJson(doc, body);
        int code = http.POST(body);
        if(code == 200 || code == 201) Serial.println("[NET] Obstacle Sent");
        http.end();
        lastReportedDist = currentDist;
        lastObstacleSend = currentMillis;
      }
    }

    // NIGHT SEND
    int currentLDR = sharedLDR;
    String nightState = (currentLDR < LDR_THRESHOLD) ? "dark_detected" : "light_detected";
    if (nightState != lastNightState || 
        currentMillis - lastNightSend > 10000 || 
        abs(currentLDR - lastReportedLDR) > LDR_CHANGE_THRESHOLD) {
      WiFiClientSecure client;
      client.setInsecure();
      HTTPClient http;
      http.begin(client, String(serverUrl) + "/api/activity");
      http.addHeader("Content-Type", "application/json");
      http.addHeader("Authorization", "Bearer " + accessToken);

      StaticJsonDocument<300> doc;
      doc["device_id"] = DEVICE_ID;
      doc["event_type"] = nightState;
      JsonObject pl = doc.createNestedObject("payload");
      pl["ldr_value"] = currentLDR;
      pl["led_status"] = (nightState == "dark_detected") ? "ON" : "OFF";
      pl["brightness_level"] = (currentLDR < LDR_THRESHOLD) ? "low" : "high";
      pl["timestamp"] = getISO8601Timestamp();
      
      String body;
      serializeJson(doc, body);
      int code = http.POST(body);
      if(code == 200 || code == 201) Serial.println("[NET] Night Event Sent");
      http.end();
      lastNightState = nightState;
      lastReportedLDR = currentLDR;
      lastNightSend = currentMillis;
    }
    delay(100);
  }
}

// ================= HARDWARE HELPERS (THESE WERE MISSING) =================

long readUltrasonicCM() {
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  long duration = pulseIn(echoPin, HIGH);
  return duration * 0.034 / 2; 
}

void buzzAccordingToDistance(long distance) {
  if (distance < 2 || distance > 400) {
    noTone(buzzerPin); 
    return;
  }
  int delayTime = map(distance, 2, 400, 50, 1000);
  
  tone(buzzerPin, 4000); 
  delay(50);            
  noTone(buzzerPin);
  delay(delayTime);
}