# Water Detector Integration Guide - Arduino to Backend

## Quick Reference

**Water Detector Sensor:** Capacitive moisture sensor or water drop detection module
**API Endpoint:** `POST /api/water`
**No Authentication Required** (device sends data directly)

---

## Integration Endpoints

### 1. Send Water Detection Data

**Endpoint:** `POST /api/water`

**When to Use:**
When water is detected or periodically (every 5-10 seconds for continuous monitoring)

**Request Format:**
```
POST /api/water HTTP/1.1
Host: 192.168.1.100:5000
Content-Type: application/json

{
  "device_id": 63,
  "detected": 1,
  "sensor_value": 850,
  "sensitivity_level": 500
}
```

**Parameters:**
- `device_id` (required): Your device ID from database (e.g., 63)
- `detected` (required): 1 if water detected, 0 if no water (boolean as int)
- `sensor_value` (optional): Raw analog sensor reading (0-1023 for ADC)
- `sensitivity_level` (optional): Detection threshold (default: 500)

**Arduino Code Example:**
```cpp
#include <ArduinoJson.h>

const int WATER_SENSOR_PIN = A0;
const int SENSITIVITY_THRESHOLD = 500;

void sendWaterDetection() {
  // Read sensor value
  int sensorValue = analogRead(WATER_SENSOR_PIN);
  int detected = sensorValue > SENSITIVITY_THRESHOLD ? 1 : 0;
  
  // Create JSON payload
  StaticJsonDocument<200> doc;
  doc["device_id"] = 63;
  doc["detected"] = detected;
  doc["sensor_value"] = sensorValue;
  doc["sensitivity_level"] = SENSITIVITY_THRESHOLD;
  
  // Serialize to string
  String payload;
  serializeJson(doc, payload);
  
  // Send via GSM
  String httpRequest = "POST /api/water HTTP/1.1\r\n";
  httpRequest += "Host: 192.168.1.100:5000\r\n";
  httpRequest += "Content-Type: application/json\r\n";
  httpRequest += "Content-Length: " + String(payload.length()) + "\r\n";
  httpRequest += "Connection: close\r\n\r\n";
  httpRequest += payload;
  
  gsmSerial.print(httpRequest);
  
  // Wait for response
  delay(2000);
  while (gsmSerial.available()) {
    Serial.println(gsmSerial.readStringUntil('\n'));
  }
}

void loop() {
  // Send water detection every 10 seconds
  static unsigned long lastSend = 0;
  if (millis() - lastSend > 10000) {
    sendWaterDetection();
    lastSend = millis();
  }
}
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Water detection event recorded",
  "data": {
    "water_id": 123,
    "device_id": 63,
    "serial_number": "GL001",
    "detected": 1,
    "sensor_value": 850,
    "sensitivity_level": 500,
    "timestamp": "2025-11-25T10:30:00.000Z"
  }
}
```

---

### 2. Get Latest Water Status (Dashboard)

**Endpoint:** `GET /api/water`

**Authentication:** Required (JWT token)

**Request:**
```bash
curl -H "Authorization: Bearer <token>" http://localhost:5000/api/water
```

**Response:**
```json
{
  "success": true,
  "data": {
    "water_id": 123,
    "device_id": 63,
    "serial_number": "GL001",
    "detected": 1,
    "sensor_value": 850,
    "sensitivity_level": 500,
    "timestamp": "2025-11-25T10:30:00.000Z"
  }
}
```

---

### 3. Get Water Detection History

**Endpoint:** `GET /api/water/history`

**Authentication:** Required (JWT token)

**Query Parameters:**
- `startDate` (optional): YYYY-MM-DD HH:MM:SS format
- `endDate` (optional): YYYY-MM-DD HH:MM:SS format
- `limit` (optional): Max results (default: 100)

**Request:**
```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:5000/api/water/history?startDate=2025-11-20&endDate=2025-11-25&limit=50"
```

**Response:**
```json
{
  "success": true,
  "count": 3,
  "data": [
    {
      "water_id": 123,
      "device_id": 63,
      "serial_number": "GL001",
      "detected": 1,
      "sensor_value": 850,
      "timestamp": "2025-11-25T10:30:00.000Z"
    },
    ...
  ]
}
```

---

### 4. Get Water Detection Statistics

**Endpoint:** `GET /api/water/stats`

**Authentication:** Required (JWT token)

**Query Parameters:**
- `days` (optional): Number of days to look back (default: 7)

**Request:**
```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:5000/api/water/stats?days=30"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "total_detections": 45,
    "water_detected_count": 5,
    "avg_sensor_value": 320.5,
    "max_sensor_value": 950,
    "min_sensor_value": 100,
    "last_detection_time": "2025-11-25T10:30:00.000Z"
  }
}
```

---

### 5. Dashboard Water Status (Real-time)

**Endpoint:** `GET /api/dashboard/water`

**Authentication:** Required (JWT token)

**Returns latest water detector status for dashboard display:**

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:5000/api/dashboard/water"
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "water_id": 123,
      "device_id": 63,
      "serial_number": "GL001",
      "detected": 1,
      "sensor_value": 850,
      "sensitivity_level": 500,
      "timestamp": "2025-11-25T10:30:00.000Z"
    }
  ]
}
```

---

## Database Schema

### water_detector_status Table
```sql
CREATE TABLE water_detector_status (
  water_id int NOT NULL AUTO_INCREMENT,
  device_id int NOT NULL,
  detected tinyint(1) NOT NULL DEFAULT 0,
  sensor_value int,
  sensitivity_level int DEFAULT 500,
  timestamp datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (water_id),
  KEY idx_water_device_time (device_id, timestamp),
  FOREIGN KEY (device_id) REFERENCES device (device_id)
);
```

### device_status Updates
```sql
-- Added water detection fields to device_status table:
ALTER TABLE device_status ADD COLUMN water_detected TINYINT(1) DEFAULT 0;
ALTER TABLE device_status ADD COLUMN water_sensor_value INT;
```

---

## Real-Time Events (Socket.io)

When water is detected, a real-time event is emitted:

**Event Name:** `water_detection`

**Event Data:**
```json
{
  "water_id": 123,
  "device_id": 63,
  "serial_number": "GL001",
  "detected": 1,
  "sensor_value": 850,
  "sensitivity_level": 500,
  "timestamp": "2025-11-25T10:30:00.000Z"
}
```

**Frontend Socket.io Listener:**
```typescript
io.on('water_detection', (data) => {
  console.log('Water detected near device:', data.serial_number);
  // Show alert to user
  showAlert(`⚠️ Water detected: ${data.sensor_value}`);
});
```

---

## Automatic Alert Generation

When `detected = 1`, the system automatically creates an alert in the `alert` table:

```sql
INSERT INTO alert (device_id, user_id, alert_type, alert_description, trigger_type)
VALUES (63, 5, 'Water Detection', 'Water detected near device', 'water_detector');
```

This alert will be visible on the dashboard and can trigger push notifications.

---

## Hardware Setup

### Components Needed:
1. **Capacitive Moisture Sensor** (e.g., DFRobot Analog)
   - Analog Output (A0-A5 on Arduino)
   - Supply voltage: 3.3V - 5V
   - Output range: 0-1023 ADC

   OR

2. **Water Drop Detection Module**
   - Digital/Analog output
   - Supply: 5V
   - More sensitive to discrete water drops

### Arduino Wiring (Capacitive Sensor):
```
Sensor VCC  → Arduino 5V
Sensor GND  → Arduino GND
Sensor Out  → Arduino A0 (Analog Input)
```

### Arduino Wiring (Water Drop Module):
```
Module VCC  → Arduino 5V
Module GND  → Arduino GND
Module DO   → Arduino D7 (Digital Input - optional)
Module AO   → Arduino A0 (Analog Input)
```

---

## Sensor Calibration

1. **No Water (Dry):**
   - Typical reading: 100-400 ADC
   - This is your **LOW baseline**

2. **With Water (Wet):**
   - Typical reading: 600-1000 ADC
   - This is your **HIGH baseline**

3. **Set Sensitivity Threshold:**
   ```cpp
   // Threshold at midpoint
   const int THRESHOLD = 500;  // (LOW + HIGH) / 2
   ```

4. **Adjust if needed:**
   ```cpp
   if (TOO_MANY_FALSE_POSITIVES) {
     // Increase threshold
     const int THRESHOLD = 600;
   } else if (MISSING_REAL_DETECTIONS) {
     // Decrease threshold
     const int THRESHOLD = 400;
   }
   ```

---

## Send Intervals (Recommended)

| Event | Interval | Details |
|-------|----------|---------|
| Normal Check | 10 seconds | Send periodically |
| Water Detected | Immediate | Send right away when detected |
| Alert Cooldown | 5 minutes | Wait before sending duplicate alert |

---

## Error Handling

**Common Issues:**

1. **Device ID not found:**
   ```
   HTTP 404 - Device not found
   ```
   → Verify device_id in Arduino code matches database

2. **Missing required fields:**
   ```
   HTTP 400 - Missing required fields: device_id, detected
   ```
   → Check JSON payload includes all required fields

3. **Sensor always detecting water:**
   - Lower the sensitivity threshold
   - Clean the sensor
   - Check sensor calibration

4. **Sensor never detecting water:**
   - Increase the sensitivity threshold
   - Verify sensor is connected
   - Check power supply (should be 3.3-5V)

---

## Testing

### Test with cURL:
```bash
# Test water detection ON
curl -X POST http://localhost:5000/api/water \
  -H "Content-Type: application/json" \
  -d '{
    "device_id": 63,
    "detected": 1,
    "sensor_value": 850,
    "sensitivity_level": 500
  }'

# Test water detection OFF
curl -X POST http://localhost:5000/api/water \
  -H "Content-Type: application/json" \
  -d '{
    "device_id": 63,
    "detected": 0,
    "sensor_value": 200,
    "sensitivity_level": 500
  }'

# Get latest status
curl -H "Authorization: Bearer <token>" \
  http://localhost:5000/api/water

# Get stats
curl -H "Authorization: Bearer <token>" \
  "http://localhost:5000/api/water/stats?days=7"
```

---

## Integration Checklist

- [ ] Water sensor hardware connected to Arduino
- [ ] Sensor calibrated and tested
- [ ] Arduino code updated with water detection function
- [ ] Device ID (63) verified in database
- [ ] GSM module sending POST requests successfully
- [ ] Backend receiving water detection data
- [ ] Database tables created (`water_detector_status`, `device_status` updated)
- [ ] Dashboard displaying water status
- [ ] Alerts triggered when water detected
- [ ] Socket.io events emitted in real-time
- [ ] Frontend listening to water_detection events
- [ ] Testing completed with actual device

