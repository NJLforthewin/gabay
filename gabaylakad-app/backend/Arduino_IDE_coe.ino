#include <TinyGPSPlus.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <WiFiClientSecure.h> 
#include <HardwareSerial.h>
#include <time.h>
#include <sntp.h>

// ================= CREDENTIALS & CONFIG =================
const char* ssid = "You";             
const char* password = "123456789";   
const char* serverUrl = "https://gabay-backend.onrender.com"; 

// *** SMS CONFIGURATION ***
const String PHONE_NUMBER = "+639610778738"; // <--- CHANGE THIS TO YOUR NUMBER

// Device Config
const int DEVICE_ID = 118;
const char* DEVICE_SERIAL = "050";

// ================= GLOBAL SHARED VARIABLES =================
volatile long sharedDistance = 0;
volatile int sharedLDR = 0;
volatile bool gpsValid = false;
volatile unsigned long lastGPSValidTime = 0;  // Track when GPS was last valid (NEW - FIX GPS STALENESS)
volatile double sharedLat = 0.0;
volatile double sharedLng = 0.0;
volatile double sharedAlt = 0.0;
volatile double sharedSpeed = 0.0;
volatile double sharedHeading = 0.0;
volatile double sharedHdop = 0.0;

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
  Serial.println(" GABAY SYSTEM: PRODUCTION + SMS");
  Serial.println(" Core 1: Sensors & SMS (Safety)");
  Serial.println(" Core 0: HTTPS & Render (Backend)");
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
        lastGPSValidTime = millis();  // Update GPS validity timestamp (NEW - FIX GPS STALENESS)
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

  // NEW: SEND TO API (Emergency Event)
  if(WiFi.status() == WL_CONNECTED) {
    WiFiClientSecure client;
    client.setInsecure();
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

// ================= NETWORK LOOP (HTTPS / RENDER) =================

void networkLoop(void * pvParameters) {
  String accessToken = "";
  
  unsigned long lastLocationSend = 0;
  unsigned long lastObstacleSend = 0;
  unsigned long lastNightSend = 0;
  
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
    Serial.println("[NET] Fetching Token (Might take 120s if Render sleeps)...");
    
    WiFiClientSecure client;
    client.setInsecure();
    client.setTimeout(120);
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

    // SEND LOCATION - Only if GPS recently valid (FIX GPS STALENESS)
    unsigned long timeSinceLastGPS = currentMillis - lastGPSValidTime;
    bool recentGPS = gpsValid && (timeSinceLastGPS < 30000);  // GPS valid within last 30 sec
    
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
        pl["timestamp"] = getISO8601Timestamp();  // Real device timestamp
        pl["device_boot_ms"] = currentMillis;     // Optional: for debugging
        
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
      pl["timestamp"] = getISO8601Timestamp();  // Real device timestamp
      pl["device_boot_ms"] = currentMillis;     // Optional: for debugging
      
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