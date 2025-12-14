#include <TinyGPSPlus.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <WiFiClient.h> 
#include <HardwareSerial.h>
#include <time.h>
#include <sntp.h>

// ================= CREDENTIALS & CONFIG (LOCAL TESTING) =================
const char* ssid = "You";             
const char* password = "123456789";   
const char* serverUrl = "http://192.168.1.2:5000";

// *** SMS CONFIGURATION ***
const String PHONE_NUMBER = "+639610778738"; // <--- CHANGE THIS TO YOUR NUMBER

// Device Config
const int DEVICE_ID = 118;
const char* DEVICE_SERIAL = "050";

// ================= BATTERY MONITORING CONFIG =================
const int BATTERY_PIN = A3;           // ADC pin for battery voltage (ESP32 A3 = GPIO39)
const float MAX_VOLTAGE = 4.2;        // 4.2V for fully charged Li-ion
const float MIN_VOLTAGE = 3.0;        // 3.0V for battery critical
const int ADC_MAX = 4095;             // 12-bit ADC on ESP32
const unsigned long BATTERY_INTERVAL = 30000;  // Send battery every 30 seconds for testing (change to 300000 for 5 mins in production)
const float BATTERY_CALIBRATION = 60.0;  // ⚠️ CALIBRATION MULTIPLIER: Adjusted for actual voltage divider
                                         // Battery shows ADC=45 as 0.07V but actual is ~4.2V
                                         // Multiplier: 4.2 / 0.07 = 60
const unsigned long HEALTH_INTERVAL = 30000;    // Send health every 30 seconds

// ================= GLOBAL SHARED VARIABLES =================
volatile long sharedDistance = 0;
volatile int sharedLDR = 0;
volatile bool gpsValid = false;
volatile unsigned long lastGPSValidTime = 0;  // Track when GPS was last valid
volatile double sharedLat = 0.0;
volatile double sharedLng = 0.0;
volatile double sharedAlt = 0.0;
volatile double sharedSpeed = 0.0;
volatile double sharedHeading = 0.0;
volatile double sharedHdop = 0.0;
String accessToken = "";  // Global access token for API requests

// ================= PIN DEFINITIONS & OBJECTS =================

TinyGPSPlus gps;

// Serial Objects
HardwareSerial gpsSerial(2);  // GPS on UART2 (Pins 16 & 17)
HardwareSerial sim800(1);     // SIM800 on UART1 (Pins 26 & 27)

// Pins
const int SIM800_RX_PIN = 26; 
const int SIM800_TX_PIN = 27; 
const int BUTTON_PIN = 4;     // Panic Button

const int trigPin = 5;
const int echoPin = 18;
const int buzzerPin = 19;
const int LDR_PIN = 35;      
const int LED_PIN = 13;      

// Thresholds
int LDR_THRESHOLD = 2000; 
const int LDR_CHANGE_THRESHOLD = 100;
const float DISTANCE_CHANGE_THRESHOLD = 5.0;

// Button Debounce Variables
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

// ================= NTP TIME SYNCHRONIZATION =================
/**
 * Setup NTP time synchronization from internet
 * Called after WiFi connects to sync device time with UTC
 */
void setupTimeSync() {
  Serial.println("[TIME] Syncing time from NTP server...");
  
  // Configure time with NTP server (UTC+8 for Philippines)
  configTime(8 * 3600, 0, "pool.ntp.org");
  
  // Wait for time to be set (up to 20 attempts, 500ms each = 10 seconds max)
  time_t now = time(nullptr);
  int attempts = 0;
  while (now < 24 * 3600 && attempts++ < 20) {
    delay(500);
    now = time(nullptr);
    Serial.print(".");
  }
  Serial.println();
  
  struct tm* timeinfo = localtime(&now);
  Serial.print("[TIME] ✓ Time synced: ");
  Serial.println(asctime(timeinfo));
}

/**
 * Get current time in ISO 8601 format (YYYY-MM-DDTHH:MM:SSZ)
 * Used for device sensor event timestamps
 */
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
  
  WiFiClient client;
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
  
  WiFiClient client;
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

void setup() {
  Serial.begin(115200);
  
  // 1. Init GPS
  gpsSerial.begin(9600, SERIAL_8N1, 16, 17);

  // 2. Init SIM800L
  sim800.begin(9600, SERIAL_8N1, SIM800_RX_PIN, SIM800_TX_PIN);

  // 3. Init Pins
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
  pinMode(buzzerPin, OUTPUT);
  pinMode(LED_PIN, OUTPUT);

  analogReadResolution(12);       
  analogSetAttenuation(ADC_11db);

  Serial.println("----------------------------------");
  Serial.println(" GABAY SYSTEM: LOCAL TEST MODE");
  Serial.println(" Core 1: Sensors & SMS (Safety)");
  Serial.println(" Core 0: HTTP & Localhost");
  Serial.println("----------------------------------");

  // 4. Wake up SIM800L
  Serial.println("[SIM] Waking up module...");
  sim800.println("AT");
  delay(100);
  sim800.println("AT+CMGF=1"); // Set SMS Text Mode

  xTaskCreatePinnedToCore(
                    networkLoop,   
                    "NetworkTask", 
                    10000,         
                    NULL,          
                    1,             
                    &NetworkTask,  
                    0);            
}

void loop() {
  // 1. Check Panic Button (Priority)
  checkPanicButton();

  // 2. Read Sensors
  long distance = readUltrasonicCM();
  sharedDistance = distance;

  buzzAccordingToDistance(distance);

  int ldrValue = analogRead(LDR_PIN);
  sharedLDR = ldrValue;
  
  if (ldrValue < LDR_THRESHOLD) digitalWrite(LED_PIN, HIGH);
  else digitalWrite(LED_PIN, LOW);

  // 3. Read GPS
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

// ================= SMS & BUTTON LOGIC =================

void checkPanicButton() {
  int reading = digitalRead(BUTTON_PIN);

  if (reading != lastButtonState) {
    lastDebounceTime = millis();
  }

  if ((millis() - lastDebounceTime) > debounceDelay) {
    // Button Pressed (LOW)
    if (reading == LOW) {
      Serial.println("\n[BUTTON] !!! PANIC BUTTON PRESSED !!!");
      
      // Audible confirmation
      tone(buzzerPin, 2000);
      delay(200);
      noTone(buzzerPin);
      
      // Send the SMS
      sendPanicSMS();
      
      // Wait to prevent spamming
      delay(2000); 
    }
  }
  lastButtonState = reading;
}

void sendPanicSMS() {
  Serial.println("[SMS] Sending Emergency Message...");
  
  // Prepare Module
  sim800.println("AT+CMGF=1"); 
  delay(200);
  
  // Set Number
  sim800.print("AT+CMGS=\"");
  sim800.print(PHONE_NUMBER);
  sim800.println("\""); 
  delay(200);
  
  // Build Message
  String msg = "EMERGENCY! Panic Button Pressed.\n";
  
  if (gpsValid) {
    msg += "Map: https://maps.google.com/?q=";
    msg += String(sharedLat, 6);
    msg += ",";
    msg += String(sharedLng, 6);
  } else {
    msg += "GPS Searching... (Location not fixed)";
  }
  
  sim800.print(msg); 
  delay(200);
  
  // Send (Ctrl+Z)
  sim800.write(26);
  
  Serial.println("[SMS] Command Sent to SIM800.");

  // SEND TO LOCAL API (Emergency Event)
  if(WiFi.status() == WL_CONNECTED) {
    WiFiClient client;
    HTTPClient http;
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
    else Serial.print("[NET] Emergency Send Error: "); Serial.println(code);
    
    http.end();
  } else {
    Serial.println("[NET] WiFi disconnected - Emergency not sent to server");
  }
}

// ================= NETWORK LOOP (HTTP / LOCAL SERVER) =================

void networkLoop(void * pvParameters) {
  unsigned long lastLocationSend = 0;
  unsigned long lastObstacleSend = 0;
  unsigned long lastNightSend = 0;
  unsigned long lastBatterySend = 0;    // NEW: Battery send timer
  unsigned long lastHealthSend = 0;     // NEW: Health heartbeat timer
  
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
  
  // Sync time from NTP server after WiFi connects
  setupTimeSync();

  while(accessToken == "") {
    Serial.println("[NET] Fetching Token from Local Server...");
    
    WiFiClient client;
    client.setTimeout(10000);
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
        delay(5000);
      }
      http.end();
    } else {
      Serial.println("[NET] ✗ Connection Failed");
      delay(5000);
    }
  }

  for(;;) {
    if(WiFi.status() != WL_CONNECTED) {
      Serial.println("[NET] Wi-Fi Lost. Reconnecting...");
      WiFi.begin(ssid, password);
      delay(1000);
      continue;
    }

    unsigned long currentMillis = millis();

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

    // SEND LOCATION - Only if GPS recently valid
    unsigned long timeSinceLastGPS = currentMillis - lastGPSValidTime;
    bool recentGPS = gpsValid && (timeSinceLastGPS < 30000);  // GPS valid within last 30 sec
    
    if (currentMillis - lastLocationSend > 5000) {
      if (recentGPS) {
        WiFiClient client;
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
        else Serial.print("[NET] Location Error: "); Serial.println(code);
        
        http.end();
      } else if (!gpsValid) {
        Serial.println("[NET] GPS not valid - skipping location");
      } else if (timeSinceLastGPS >= 30000) {
        Serial.print("[NET] GPS stale ("); Serial.print(timeSinceLastGPS / 1000); Serial.println("s) - skipping location");
      }
      lastLocationSend = currentMillis;
    }

    // SEND OBSTACLE EVENT
    long currentDist = sharedDistance;
    if (currentDist > 2 && currentDist < 400) {
      if (currentMillis - lastObstacleSend > 1000 && 
          abs(currentDist - lastReportedDist) > DISTANCE_CHANGE_THRESHOLD) {
            
        WiFiClient client;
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
        pl["device_boot_ms"] = currentMillis;
        
        String body;
        serializeJson(doc, body);
        int code = http.POST(body);
        if(code == 200 || code == 201) Serial.println("[NET] Obstacle Sent");
        
        http.end();
        lastReportedDist = currentDist;
        lastObstacleSend = currentMillis;
      }
    }

    // SEND NIGHT EVENT
    int currentLDR = sharedLDR;
    String nightState = (currentLDR < LDR_THRESHOLD) ? "dark_detected" : "light_detected";
    
    if (nightState != lastNightState || 
        currentMillis - lastNightSend > 10000 || 
        abs(currentLDR - lastReportedLDR) > LDR_CHANGE_THRESHOLD) {
          
      WiFiClient client;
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
      pl["device_boot_ms"] = currentMillis;
      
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

// ================= HARDWARE HELPERS =================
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
