# Arduino to Backend API Reference

## Quick Connection Info

**Your Server:**
```
IP: 192.168.x.x (or your public IP)
Port: 5000
Base URL: http://192.168.x.x:5000
```

**Your Device:**
```
device_id: 63 (from database)
serial_number: GL001 (from device table)
```

---

## Endpoint 1: Send Location Data

### When to Use:
Every time device gets GPS coordinates

### Request:
```
POST /api/location
Content-Type: application/json

{
  "device_id": 63,
  "latitude": 14.5995,
  "longitude": 120.9842,
  "speed": 1.2,
  "altitude": 50.5,
  "accuracy": 5.0
}
```

### Arduino Code:
```cpp
void sendLocation(float lat, float lon, float speed, float alt) {
  StaticJsonDocument<200> doc;
  doc["device_id"] = 63;
  doc["latitude"] = lat;
  doc["longitude"] = lon;
  doc["speed"] = speed;
  doc["altitude"] = alt;
  
  String payload;
  serializeJson(doc, payload);
  
  sendHttpPost("/api/location", payload);
}
```

### Expected Response:
```
201 Created
{
  "id": 123,
  "device_id": 63,
  "latitude": 14.5995,
  "longitude": 120.9842,
  ...
}
```

### Where It Shows:
- Dashboard: Location Card
- History: Location Tracking tab
- Map: Device position

---

## Endpoint 2: Send Sensor Events

### When to Use:
When vibration detected or obstacle hit

### Request:
```
POST /api/activity
Content-Type: application/json

{
  "device_id": 63,
  "event_type": "vibration",
  "payload": {
    "intensity": 0.8,
    "duration_ms": 500
  }
}
```

### Event Types:
```
"vibration"      - Motion detected
"obstacle"       - Object in path
"button_press"   - User pressed button
"fall_detect"    - Device fell
"gsm_status"     - Network status
```

### Arduino Code:
```cpp
void sendSensorEvent(String eventType, float intensity) {
  StaticJsonDocument<300> doc;
  doc["device_id"] = 63;
  doc["event_type"] = eventType;
  doc["payload"]["intensity"] = intensity;
  doc["payload"]["timestamp"] = millis();
  
  String payload;
  serializeJson(doc, payload);
  
  sendHttpPost("/api/activity", payload);
}

// Usage:
sendSensorEvent("obstacle", 0.9);
sendSensorEvent("vibration", 0.5);
```

### Expected Response:
```
200 OK
{
  "id": 456,
  "device_id": 63,
  "event_type": "obstacle",
  ...
}
```

### Where It Shows:
- Dashboard: Sensor Card
- History: Sensor Logs tab
- Alerts: Emergency History tab

---

## Endpoint 3: Send Battery Status

### When to Use:
Every 5-10 minutes or when battery changes

### Request:
```
POST /api/battery-status
Content-Type: application/json

{
  "device_id": 63,
  "battery_level": 85,
  "charging": false
}
```

### Arduino Code:
```cpp
void sendBatteryStatus(int batteryPercent, bool isCharging) {
  StaticJsonDocument<100> doc;
  doc["device_id"] = 63;
  doc["battery_level"] = batteryPercent;
  doc["charging"] = isCharging;
  
  String payload;
  serializeJson(doc, payload);
  
  sendHttpPost("/api/battery-status", payload);
}

// Usage:
int batteryLevel = readBatteryADC();  // 0-100
sendBatteryStatus(batteryLevel, false);
```

### Expected Response:
```
200 OK
{
  "id": 789,
  "device_id": 63,
  "battery_level": 85,
  ...
}
```

### Where It Shows:
- Dashboard: Battery Card
- History: Sidebar info

---

## Endpoint 4: Send Alert/Emergency

### When to Use:
User triggered emergency button or system detected fall

### Request:
```
POST /api/history
Content-Type: application/json

{
  "device_id": 63,
  "event_type": "emergency",
  "status": "active",
  "triggered_by": "user_button"
}
```

### Arduino Code:
```cpp
void sendEmergency() {
  StaticJsonDocument<150> doc;
  doc["device_id"] = 63;
  doc["event_type"] = "emergency";
  doc["status"] = "active";
  doc["triggered_by"] = "user_button";
  
  String payload;
  serializeJson(doc, payload);
  
  sendHttpPost("/api/history", payload);
}
```

### Expected Response:
```
201 Created
{
  "alert_id": 999,
  "device_id": 63,
  "event_type": "emergency",
  ...
}
```

### Where It Shows:
- Dashboard: Alert notifications
- History: Emergency History tab

---

## Helper Function: HTTP POST

```cpp
// Universal HTTP POST function for all endpoints

void sendHttpPost(String endpoint, String payload) {
  // Build HTTP request
  String httpRequest = "POST " + endpoint + " HTTP/1.1\r\n";
  httpRequest += "Host: 192.168.1.100:5000\r\n";
  httpRequest += "Content-Type: application/json\r\n";
  httpRequest += "Content-Length: " + String(payload.length()) + "\r\n";
  httpRequest += "Connection: close\r\n";
  httpRequest += "Cache-Control: no-cache\r\n";
  httpRequest += "\r\n";
  httpRequest += payload;
  
  // Send via GSM
  gsmSerial.print(httpRequest);
  
  // Read response (optional, for debugging)
  delay(2000);
  while (gsmSerial.available()) {
    String response = gsmSerial.readStringUntil('\n');
    Serial.println(response);
  }
}
```

---

## Data Send Intervals (Recommended)

```
Location:    Every 30-60 seconds
            (Drain: 30-50 mA for 2-3 sec)

Sensor:      On event triggered
            (Vibration, obstacle, button press)

Battery:     Every 5-10 minutes
            (Drain: minimal)

Emergency:   Immediately when triggered
            (No delay!)
```

---

## Complete Arduino Sketch Example

```cpp
#include <SoftwareSerial.h>
#include <ArduinoJson.h>

// Pin configuration
SoftwareSerial gsmSerial(7, 8);      // RX, TX
const int BATTERY_PIN = A0;
const int VIBRATION_PIN = 2;
const int BUTTON_PIN = 3;

// Server configuration
const char* SERVER_IP = "192.168.1.100";
const int SERVER_PORT = 5000;
const int DEVICE_ID = 63;

// Timing
unsigned long lastLocationSend = 0;
unsigned long lastBatterySend = 0;
const unsigned long LOCATION_INTERVAL = 30000;  // 30 sec
const unsigned long BATTERY_INTERVAL = 600000;  // 10 min

void setup() {
  Serial.begin(9600);
  gsmSerial.begin(9600);
  
  pinMode(BUTTON_PIN, INPUT);
  pinMode(VIBRATION_PIN, INPUT);
  
  delay(3000);
  initializeGSM();
}

void loop() {
  // Send location every 30 seconds
  if (millis() - lastLocationSend >= LOCATION_INTERVAL) {
    sendLocation(14.5995, 120.9842, 1.2, 50.5);
    lastLocationSend = millis();
  }
  
  // Send battery every 10 minutes
  if (millis() - lastBatterySend >= BATTERY_INTERVAL) {
    int battery = readBattery();
    sendBatteryStatus(battery, false);
    lastBatterySend = millis();
  }
  
  // Check for emergency button
  if (digitalRead(BUTTON_PIN) == HIGH) {
    sendEmergency();
    delay(3000);  // Debounce
  }
  
  // Check for vibration
  if (digitalRead(VIBRATION_PIN) == HIGH) {
    sendSensorEvent("vibration", 0.8);
    delay(1000);  // Debounce
  }
  
  delay(100);
}

void initializeGSM() {
  sendCommand("AT", 1000);
  sendCommand("AT+CMGF=1", 1000);
  sendCommand("AT+CNMI=2,1", 1000);
  sendCommand("AT+CPIN?", 1000);
  sendCommand("AT+CREG?", 1000);
  sendCommand("AT+CGATT=1", 1000);
  Serial.println("GSM Initialized!");
}

void sendCommand(String cmd, long timeout) {
  gsmSerial.println(cmd);
  long start = millis();
  while ((millis() - start) < timeout) {
    if (gsmSerial.available()) {
      Serial.println(gsmSerial.readStringUntil('\n'));
    }
  }
}

void sendLocation(float lat, float lon, float speed, float alt) {
  StaticJsonDocument<200> doc;
  doc["device_id"] = DEVICE_ID;
  doc["latitude"] = lat;
  doc["longitude"] = lon;
  doc["speed"] = speed;
  doc["altitude"] = alt;
  
  String payload;
  serializeJson(doc, payload);
  
  sendHttpPost("/api/location", payload);
  Serial.println("Location sent!");
}

void sendSensorEvent(String eventType, float intensity) {
  StaticJsonDocument<300> doc;
  doc["device_id"] = DEVICE_ID;
  doc["event_type"] = eventType;
  doc["payload"]["intensity"] = intensity;
  
  String payload;
  serializeJson(doc, payload);
  
  sendHttpPost("/api/activity", payload);
  Serial.println("Sensor event sent!");
}

void sendBatteryStatus(int batteryPercent, bool charging) {
  StaticJsonDocument<100> doc;
  doc["device_id"] = DEVICE_ID;
  doc["battery_level"] = batteryPercent;
  doc["charging"] = charging;
  
  String payload;
  serializeJson(doc, payload);
  
  sendHttpPost("/api/battery-status", payload);
  Serial.println("Battery status sent!");
}

void sendEmergency() {
  StaticJsonDocument<150> doc;
  doc["device_id"] = DEVICE_ID;
  doc["event_type"] = "emergency";
  doc["status"] = "active";
  doc["triggered_by"] = "user_button";
  
  String payload;
  serializeJson(doc, payload);
  
  sendHttpPost("/api/history", payload);
  Serial.println("Emergency sent!");
}

void sendHttpPost(String endpoint, String payload) {
  String httpRequest = "POST " + endpoint + " HTTP/1.1\r\n";
  httpRequest += "Host: " + String(SERVER_IP) + ":" + String(SERVER_PORT) + "\r\n";
  httpRequest += "Content-Type: application/json\r\n";
  httpRequest += "Content-Length: " + String(payload.length()) + "\r\n";
  httpRequest += "Connection: close\r\n\r\n";
  httpRequest += payload;
  
  gsmSerial.print(httpRequest);
  
  delay(2000);
  while (gsmSerial.available()) {
    Serial.println(gsmSerial.readStringUntil('\n'));
  }
}

int readBattery() {
  int rawValue = analogRead(BATTERY_PIN);
  int percentage = map(rawValue, 0, 1023, 0, 100);
  return percentage;
}
```

---

## Testing with Curl (Before Arduino)

Test your backend endpoints with these commands:

### Test Location:
```bash
curl -X POST http://localhost:5000/api/location \
  -H "Content-Type: application/json" \
  -d '{"device_id":63,"latitude":14.5995,"longitude":120.9842,"speed":1.2,"altitude":50.5}'
```

### Test Sensor:
```bash
curl -X POST http://localhost:5000/api/activity \
  -H "Content-Type: application/json" \
  -d '{"device_id":63,"event_type":"vibration","payload":{"intensity":0.8}}'
```

### Test Battery:
```bash
curl -X POST http://localhost:5000/api/battery-status \
  -H "Content-Type: application/json" \
  -d '{"device_id":63,"battery_level":85,"charging":false}'
```

### Test Emergency:
```bash
curl -X POST http://localhost:5000/api/history \
  -H "Content-Type: application/json" \
  -d '{"device_id":63,"event_type":"emergency","status":"active","triggered_by":"user_button"}'
```

If these return 200-201, your backend is ready!

---

## Summary

**No Third-Party Service Needed!**

Your Arduino just needs to:
1. ✅ Initialize GSM connection
2. ✅ Read sensors (GPS, battery, vibration)
3. ✅ Format as JSON using ArduinoJson library
4. ✅ POST to your backend endpoints
5. ✅ Dashboard auto-updates with data

**Dependencies:**
```
Arduino Only: SIM800L, TinyGPS++, ArduinoJson
Backend: Already built!
Frontend: Already built!
```

You're ready to go!
