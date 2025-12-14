# Admin Panel: Smart Cane Device & User Monitoring Strategy

## Executive Summary

The admin panel needs to monitor **device hardware condition only** while protecting **user privacy**:

✅ **CAN Monitor (Device Condition Only):**
- Device battery level
- WiFi signal strength  
- GPS signal quality (satellite count)
- Phone number & emergency contact (to reach user if device needs maintenance)

❌ **CANNOT Access (Privacy Protected):**
- Device online/offline status (indicates user activity)
- Real-time GPS coordinates
- Location history
- Movement patterns
- Panic button activation
- Alert counts or device usage patterns
- Device uptime or activity logs

This document outlines a device-maintenance-focused monitoring strategy that separates hardware diagnostics from user activity surveillance.

---

## Part 1: Current Data Flow from Arduino Device

### What the Smart Cane Device Sends

**Device Configuration** (Arduino_IDE_local.ino):
```
Device ID: 118
Serial Number: 050
Server URL: http://192.168.1.2:5000 (local) or production IP
Authentication: JWT token acquired via /api/devices/auth endpoint
WiFi: Required for all communication
GPS: Continuous for location tracking
```

### Endpoints & Data Sent

#### 1. **POST /api/devices/auth** - Device Authentication
**Frequency:** Once on startup, then periodically for token renewal
```json
REQUEST:
{
  "device_id": 118,
  "serial_number": "050"
}

RESPONSE:
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 86400
}
```
**Purpose:** Get JWT token for subsequent API calls
**Status:** ✅ Working

---

#### 2. **POST /api/location** - GPS Location Data
**Frequency:** Every 5 seconds (if GPS is valid and < 30 seconds stale)
```json
REQUEST:
{
  "device_id": 118,
  "latitude": 14.5995,
  "longitude": 120.9842,
  "altitude": 25.5,
  "speed": 1.2,          // km/h - CRITICAL for activity classification
  "heading": 45,         // degrees (0-360)
  "accuracy": 10         // HDOP value (GPS accuracy)
}

DATABASE → location_log table
PROCESSED → Device table gets updated with latest location
BROADCAST → Socket.io emits 'location_update' to connected clients
```
**Columns Updated in `device` table:**
- `last_latitude`, `last_longitude`, `last_altitude`
- `last_speed`, `last_heading`, `last_accuracy`
- `last_location_time`

**Admin Should Monitor:**
- ✅ Latest GPS coordinates (show on map)
- ✅ Device speed (is person walking? standing still?)
- ✅ GPS accuracy (is location reliable?)
- ⚠️ Location freshness (when was last update?)

**Status:** ✅ Implemented

---

#### 3. **POST /api/activity** - Sensor Events (Multiple Types)

**A) Obstacle Detection**
**Frequency:** Every 1 second if distance changes > 5cm
```json
REQUEST:
{
  "device_id": 118,
  "event_type": "obstacle",
  "payload": {
    "distance": 45,           // cm
    "direction": "front",     // front or back
    "severity": "normal",     // critical, high, medium, normal
    "timestamp": "2025-12-14T10:30:45Z"
  }
}

DATABASE → activity_log table (SHOULD BE sensor_log - see improvements)
ALERT → If severity is "critical", create alert
```
**Admin Should Monitor:**
- ✅ Recent obstacle detections
- ✅ Obstacle severity (critical = person about to hit something)
- ✅ Frequency of obstacles (safety indicator)

---

**B) Panic Button Press**
**Frequency:** On demand (user presses button)
```json
REQUEST:
{
  "device_id": 118,
  "event_type": "panic_button",
  "payload": {
    "latitude": 14.5995,
    "longitude": 120.9842,
    "gps_valid": true,
    "timestamp": "2025-12-14T10:30:45Z",
    "message": "Panic button activated"
  }
}

DATABASE → activity_log table
SMS → Sends to configured phone number via SIM800
ALERT → Creates EMERGENCY alert in system
```
**Admin Should Monitor:**
- 🔴 **CRITICAL**: Panic button activations
- Location when button was pressed
- GPS validity at time of panic
- Response status (SMS sent successfully?)

---

**C) Night Reflector Detection**
**Frequency:** Every 10 seconds or when LDR crosses threshold
```json
REQUEST:
{
  "device_id": 118,
  "event_type": "dark_detected",  // OR "light_detected"
  "payload": {
    "ldr_value": 1500,            // 0-4095 (ADC reading)
    "led_status": "ON",
    "brightness_level": "low",    // low or high
    "timestamp": "2025-12-14T10:30:45Z"
  }
}

DATABASE → activity_log table (SHOULD BE sensor_log - see improvements)
HARDWARE → LED on cane automatically turns on when dark
```
**Admin Should Monitor:**
- ✅ Night reflector status (is LED working?)
- ✅ Ambient light levels (dark environment detected?)
- ✅ LED state (on/off)

---

### What's Missing from Arduino Code

#### ❌ **CRITICAL: Battery Status**
Arduino code does NOT send battery level.

**What should be added:**
```cpp
// MISSING from Arduino_IDE_local.ino
const int BATTERY_PIN = A0;  // ADC pin for battery voltage

// Every 5 minutes, add:
if (currentMillis - lastBatterySend > 300000) {
  int batteryLevel = readBatteryLevel();  // 0-100%
  
  StaticJsonDocument<100> doc;
  doc["device_id"] = DEVICE_ID;
  doc["battery_level"] = batteryLevel;
  doc["charging"] = false;  // or true if charger connected
  
  http.begin(client, String(serverUrl) + "/api/battery-status");
  // ... send to backend
  
  lastBatterySend = currentMillis;
}
```

**Impact on Admin:**
- 🔴 **CRITICAL**: Cannot monitor device battery status
- Admin won't know if device is about to die
- Risk: Device stops sending data mid-emergency

**Database Change Needed:**
```sql
ALTER TABLE device ADD COLUMN battery_level INT;
ALTER TABLE device ADD COLUMN battery_last_update DATETIME;
ALTER TABLE device ADD COLUMN is_charging BOOLEAN;
```

---

#### ❌ **CRITICAL: Device Health Heartbeat**
No explicit health/heartbeat endpoint exists.

**What should be added:**
```cpp
// MISSING - Add device health check every 30 seconds
if (currentMillis - lastHealthSend > 30000) {
  StaticJsonDocument<200> doc;
  doc["device_id"] = DEVICE_ID;
  doc["serial_number"] = DEVICE_SERIAL;
  doc["wifi_rssi"] = WiFi.RSSI();        // WiFi signal strength (-30 to -90 dBm)
  doc["gps_satellites"] = gps.satellites.value();  // Number of GPS satellites
  doc["free_ram"] = ESP.getFreeHeap();
  doc["uptime_seconds"] = millis() / 1000;
  
  http.begin(client, String(serverUrl) + "/api/device-health");
  // ... send to backend
}
```

**Impact on Admin:**
- 🔴 **CRITICAL**: Cannot detect device offline status
- No way to monitor WiFi signal quality
- No GPS satellite count (indicates GPS accuracy/validity)

**Database Change Needed:**
```sql
ALTER TABLE device ADD COLUMN wifi_rssi INT;
ALTER TABLE device ADD COLUMN gps_satellites INT;
ALTER TABLE device ADD COLUMN device_uptime INT;
ALTER TABLE device ADD COLUMN health_last_update DATETIME;
```

---

#### ❌ **INCOMPLETE: Activity Classification**
Device sends speed, but backend must classify activity.

**Current Implementation:**
```
Device sends:  speed: 1.2 km/h
Backend should classify:
  - walking: 0.5-3 km/h
  - running: > 3 km/h
  - idle: 0 km/h (stationary)
  - error: GPS invalid
```

**Status:** Activity classification logic may not be fully implemented in backend

---

## Part 2: User Information the Admin Needs

### User Profile Data (From `user` table)

**LOCATION & ACTIVITY DATA ARE HIDDEN - Only Device Maintenance Contact Info Visible**

The admin should see ONLY contact info and account status:

```typescript
// User identified by device
{
  user_id: 5,
  username: "juan_dela_cruz",
  first_name: "Juan",
  last_name: "Dela Cruz",
  
  // Contact information (ADMIN NEEDS THIS TO REACH USER)
  phone_number: "+639610778738",        // ✅ CAN SEE - to contact user
  email: "juan@example.com",            // ✅ CAN SEE - to contact user
  
  // Device association
  device_id: 118,
  serial_number: "050",
  
  // Account status (for admin management)
  is_active: 1,
  deleted_at: null,
  is_verified: 1,
  
  // Blind profile (clinical info only, NOT location)
  blind_profile: {
    vision_type: "total_blindness",     // ✅ CAN SEE
    age: 45,
    gender: "M",
    emergency_contact_name: "Maria",    // ✅ CAN SEE
    emergency_contact_phone: "+639123456789"  // ✅ CAN SEE
  },
  
  account_created: "2024-06-15 14:30:00"
}

// HIDDEN FROM ADMIN:
// ❌ Current GPS location
// ❌ Location history
// ❌ Home address
// ❌ Device online/offline status (privacy - indicates if user is using device)
// ❌ Device usage patterns or activity logs
// ❌ Panic button history
// ❌ Medical notes (sensitive)
// ❌ Location history
// ❌ Home address
```

### Device Information (From `device` table)

**ONLY HARDWARE CONDITION VISIBLE - Activity & Status Data Hidden**

```typescript
{
  device_id: 118,
  serial_number: "050",
  user_id: 5,
  
  // Hardware condition (VISIBLE TO ADMIN - for maintenance)
  battery_level: 75,              // ✅ 0-100% - admin needs to know if device will die
  battery_last_update: "2025-12-14 10:25:00",
  is_charging: false,
  wifi_rssi: -55,                 // ✅ dBm (-30 excellent, -90 poor) - signal quality
  gps_satellites: 8,              // ✅ More = better signal quality
  
  // Night reflector status
  led_status: "ON",               // ✅ Is LED working?
  last_ldr_value: 1500,           // ✅ Brightness level sensor working?
  
  // Device metadata
  device_type: "smart_cane",
  firmware_version: "1.2.3",
  registered_at: "2024-06-15 14:30:00"
}

// HIDDEN FROM ADMIN:
// ❌ last_latitude, last_longitude (NO LOCATION)
// ❌ last_speed, last_heading, last_altitude (NO LOCATION)
// ❌ device_uptime (indicates how long device has been in use)
// ❌ is_online (indicates if user is actively using device NOW)
// ❌ last_location_time (indicates user activity)
// ❌ recent_obstacle_count (indicates device usage patterns)
// ❌ last_panic_timestamp (privacy sensitive)

---

## Part 3: Admin Panel Requirements

### Dashboard Overview Card (Device Condition Monitoring Only)

```
┌──────────────────────────────────────────────────────────┐
│ DEVICE: GL-050 | User: Juan Dela Cruz                    │
│ Contact: +639610778738 | juan@example.com               │
├──────────────────────────────────────────────────────────┤
│                                                          │
│ ⚡ BATTERY: 75% | Status: Not Charging                   │
│   Last Check: 30 sec ago                                │
│                                                          │
│ 📶 WiFi Signal: -55 dBm (GOOD)                          │
│   GPS Satellites: 8 (GOOD SIGNAL)                       │
│                                                          │
│ 🌙 Night Reflector: LED ON                              │
│   Sensor: Working (brightness: 1500)                    │
│                                                          │
│ ⚠️ NO USER ACTIVITY DATA SHOWN                           │
│   (Device online/offline status hidden for privacy)      │
│   (Location data hidden for privacy)                     │
│   (Usage patterns hidden for privacy)                    │
│                                                          │
│ ACTION: If battery low, contact user to charge device   │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

### Real-Time Activity Feed

Admin should see recent events in order:
1. **Timestamp**
2. **Event Type** (panic, obstacle, activity, battery, etc.)
3. **Details** (distance, severity, location, etc.)
4. **Status** (acknowledged, responded, pending)

### Device Health Status Indicator

```
Device Status Colors:
🟢 GREEN  - All systems normal (location updated < 1min, battery > 30%)
🟡 YELLOW - Warning state (battery 10-30%, location stale 1-5min, weak WiFi)
🔴 RED    - Critical state (device offline > 5min, battery < 10%, panic alert)
⚫ GRAY   - Device not registered or offline > 30min
```

### Alert Types to Monitor (Device Condition Only)

| Alert Type | Trigger | Severity | Admin Action | Privacy |
|-----------|---------|----------|--------------|---------|
| **Battery Critical** | Battery < 10% | 🔴 Critical | Contact user: "Your device battery is low, please charge" | ✅ Safe - hardware only |
| **Battery Low** | Battery 10-30% | 🟡 Warning | Send email: "Device battery low" | ✅ Safe - hardware only |
| **WiFi Weak** | RSSI < -70 dBm | 🟡 Warning | Monitor (connection may drop soon) | ✅ Safe - signal quality |
| **GPS Weak** | < 4 satellites | 🟡 Warning | Monitor (device may have trouble with GPS) | ✅ Safe - signal quality |
| **LED Malfunction** | LED not responding | 🔴 Critical | Contact user: "Night reflector needs repair" | ✅ Safe - hardware failure |
| **Sensor Malfunction** | LDR not working | 🟡 Warning | Note for service: "Light sensor may need repair" | ✅ Safe - hardware failure |

**NOT monitored (Privacy Protected):**
- ❌ Device online/offline status
- ❌ User panic button activation
- ❌ User activity or movement patterns
- ❌ Location data of any kind

---

## Part 4: Database Updates Needed

### Current Tables
```
✅ user                 - User info (verified, active, deleted)
✅ device              - Device info (basic)
✅ location_log        - GPS location history
⚠️ activity_log        - MIXED (user movement + sensor events)
❌ sensor_log          - EXISTS but UNUSED
❌ device_health       - MISSING
```

### Required Schema Changes

#### 1. Extend `device` table with health & battery columns
```sql
ALTER TABLE device 
ADD COLUMN battery_level INT DEFAULT NULL,
ADD COLUMN battery_last_update DATETIME DEFAULT NULL,
ADD COLUMN is_charging BOOLEAN DEFAULT 0,
ADD COLUMN wifi_rssi INT DEFAULT NULL,
ADD COLUMN gps_satellites INT DEFAULT NULL,
ADD COLUMN device_uptime INT DEFAULT NULL,
ADD COLUMN health_last_update DATETIME DEFAULT NULL,
ADD COLUMN firmware_version VARCHAR(20) DEFAULT NULL;
```

#### 2. Create `device_health` table for historical tracking
```sql
CREATE TABLE device_health (
  id INT PRIMARY KEY AUTO_INCREMENT,
  device_id INT NOT NULL,
  battery_level INT,
  wifi_rssi INT,
  gps_satellites INT,
  device_uptime INT,
  free_ram INT,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (device_id) REFERENCES device(device_id),
  KEY idx_device_time (device_id, timestamp)
);
```

#### 3. Move sensor events from `activity_log` to `sensor_log`
```sql
-- sensor_log already exists, just need to populate it correctly:
INSERT INTO sensor_log (device_id, sensor_type, sensor_value, timestamp)
SELECT device_id, event_type, JSON_EXTRACT(payload, '$.distance'), timestamp
FROM activity_log
WHERE event_type IN ('obstacle', 'vibration', 'button_press', 'dark_detected', 'light_detected', 'water_detected');
```

#### 4. Create alert tracking table
```sql
CREATE TABLE device_alerts (
  alert_id INT PRIMARY KEY AUTO_INCREMENT,
  device_id INT NOT NULL,
  user_id INT NOT NULL,
  alert_type VARCHAR(50) NOT NULL,  -- panic, battery_low, offline, etc.
  severity VARCHAR(10),              -- critical, warning, info
  message TEXT,
  data JSON,                         -- Additional context
  is_acknowledged BOOLEAN DEFAULT 0,
  acknowledged_by INT,              -- admin_user_id
  acknowledged_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (device_id) REFERENCES device(device_id),
  FOREIGN KEY (user_id) REFERENCES user(user_id),
  KEY idx_device_severity (device_id, severity),
  KEY idx_created (created_at)
);
```

---

## Part 5: API Endpoints Needed

### For Admin Dashboard

#### Get User + Device Combined View (Privacy-Protected)
```
GET /api/admin/users/:userId/device-status

Response:
{
  user: {
    user_id: 5,
    username: "juan_dela_cruz",
    email: "juan@example.com",
    first_name: "Juan",
    last_name: "Dela Cruz",
    is_active: 1,
    is_verified: 1,
    blind_profile: { vision_type: "total_blindness", age: 45 }
    // ❌ NO phone, emergency contact, or location data
  },
  device: {
    serial_number: "050",
    battery_level: 75,
    wifi_rssi: -55,
    gps_satellites: 8,
    device_uptime: 3600,
    led_status: "ON",
    is_online: true,
    last_health_update: "2025-12-14 10:30:00"
    // ❌ NO location coordinates
  },
  recentAlerts: [
    { type: 'obstacle', count: 3, timeframe: 'last_30_min' },
    { type: 'battery_warning', severity: 'warning', timestamp: null },
    // ❌ Obstacle alerts show COUNT not LOCATION
  ],
  panicButton: {
    last_pressed: null,  // null if never pressed today
    is_acknowledged: true
  },
  healthStatus: 'green|yellow|red|gray'
}
```

#### Get Device Health History
```
GET /api/admin/devices/:deviceId/health-history?hours=24

Response: Array of health snapshots (battery, WiFi, GPS, etc.)
```

#### Get All Devices Status (Overview)
```
GET /api/admin/devices/status/overview

Response: Array of all devices with condensed status
[
  {
    device_id: 118,
    serial: "050",
    user_name: "Juan Dela Cruz",
    battery: 75,
    location: { lat, lng },
    status: "green|yellow|red|gray",
    last_update: timestamp,
    active_alerts: 0
  },
  ...
]
```

#### Acknowledge Alert
```
POST /api/admin/alerts/:alertId/acknowledge

Request:
{
  acknowledged_by: adminUserId,
  notes: "Called user, device charging now"
}

Response: Updated alert with acknowledged status
```

---

## Part 8: Privacy & Data Protection Framework

### Admin Privacy Boundaries (Device Maintenance Only)

The admin can see device condition and contact info but **CANNOT** see user activity:

```
✅ ALLOWED (Device Hardware & Maintenance):
   - Battery level and charging status
   - WiFi signal strength (dBm)
   - GPS satellite count (signal quality only)
   - LED/Night reflector status
   - Sensor functionality status
   - Phone number & email (to contact user about device)
   - Emergency contact (to reach user if device needs service)

❌ FORBIDDEN (User Privacy):
   - Real-time GPS coordinates
   - Location history
   - Movement patterns or activity logs
   - Home address or frequent locations
   - Device online/offline status (indicates user activity)
   - Device uptime or usage patterns
   - Panic button activation history
   - Medical records or sensitive health notes
   - User activity or behavior analysis
```

### Why This Privacy Model?

1. **Legal Compliance** - GDPR, Data Privacy Act, Philippines Data Privacy Act
2. **User Trust** - Blind persons must NOT feel surveilled or tracked
3. **Safety** - Prevents unauthorized surveillance or stalking
4. **Professional Ethics** - Admin role is device maintenance, not surveillance
5. **Consent** - User agreed to share device condition, not activity

### Data Access Hierarchy (STRICT)

```
User (Blind Person)
├─ Own location history (for themselves)
├─ Own device status
├─ Can manage privacy settings
└─ Can contact admin for device issues

Admin Dashboard (DEVICE MAINTENANCE ONLY)
├─ Battery & charging status (for maintenance)
├─ WiFi/GPS signal quality (for maintenance)
├─ Sensor health (for maintenance)
├─ User contact info (to reach them about device)
├─ CANNOT see device online/offline status
├─ CANNOT see location or activity
└─ CANNOT see usage patterns

User's Own App (USER OWNS THIS DATA)
├─ Full location history
├─ Real-time location
├─ Activity logs and movement patterns
├─ All personal data
└─ Option to share with family members (user's choice)

Emergency Services (EMERGENCY ONLY)
├─ Gets location ONLY if user presses panic button
├─ Explicit consent from user required
└─ Only during emergency situations
```
├─ Would get location ONLY if user activates panic button
├─ Consent must be explicit
└─ Only during emergency situations
```

### Data Retention for Privacy

```sql
-- Device location is stored for the user's benefit
-- Admin does NOT access this data
SELECT * FROM location_log
WHERE device_id = ? AND timestamp > NOW() - INTERVAL 30 DAY;
-- ↑ Only the user's own app queries this

-- Admin only sees anonymized metrics
SELECT COUNT(*) as obstacle_count
FROM activity_log
WHERE device_id = ? AND event_type = 'obstacle'
AND timestamp > NOW() - INTERVAL 30 MINUTE;
-- ↑ Just a count, no location context
```

---

## Part 8: Implementation Roadmap

### Priority 1: Add Battery Monitoring (CRITICAL)

```cpp
// ================= BATTERY MONITORING =================
const int BATTERY_PIN = A3;  // ADC pin connected to battery

// Voltage divider calibration (adjust based on your hardware)
const float MAX_VOLTAGE = 4.2;  // 4.2V for fully charged Li-ion
const float MIN_VOLTAGE = 3.0;  // 3.0V for battery critical
const int ADC_MAX = 4095;       // 12-bit ADC

int readBatteryLevel() {
  int adcValue = analogRead(BATTERY_PIN);
  float voltage = (adcValue / (float)ADC_MAX) * 3.3 * 2;  // *2 if using voltage divider
  
  // Clamp voltage to valid range
  voltage = max(MIN_VOLTAGE, min(MAX_VOLTAGE, voltage));
  
  // Convert to percentage
  int percentage = (int)(((voltage - MIN_VOLTAGE) / (MAX_VOLTAGE - MIN_VOLTAGE)) * 100);
  return constrain(percentage, 0, 100);
}

bool isCharging() {
  // If you have a charging indicator pin, check it here
  // For now, return false (implement based on your hardware)
  return false;
}

void sendBatteryStatus() {
  int batteryLevel = readBatteryLevel();
  
  WiFiClient client;
  HTTPClient http;
  http.begin(client, String(serverUrl) + "/api/battery-status");
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", "Bearer " + accessToken);
  
  StaticJsonDocument<150> doc;
  doc["device_id"] = DEVICE_ID;
  doc["serial_number"] = DEVICE_SERIAL;
  doc["battery_level"] = batteryLevel;
  doc["is_charging"] = isCharging();
  doc["timestamp"] = getISO8601Timestamp();
  
  String body;
  serializeJson(doc, body);
  int code = http.POST(body);
  
  if(code == 200 || code == 201) {
    Serial.print("[NET] Battery Status Sent: "); Serial.print(batteryLevel); Serial.println("%");
  } else {
    Serial.print("[NET] Battery Status Error: "); Serial.println(code);
  }
  
  http.end();
}
```

### Priority 2: Add Device Health Heartbeat (CRITICAL)

```cpp
// ================= DEVICE HEALTH HEARTBEAT =================
void sendDeviceHealth() {
  WiFiClient client;
  HTTPClient http;
  http.begin(client, String(serverUrl) + "/api/device-health");
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", "Bearer " + accessToken);
  
  StaticJsonDocument<250> doc;
  doc["device_id"] = DEVICE_ID;
  doc["serial_number"] = DEVICE_SERIAL;
  doc["wifi_rssi"] = WiFi.RSSI();           // WiFi signal strength
  doc["gps_satellites"] = gps.satellites.value();
  doc["free_ram"] = ESP.getFreeHeap();
  doc["uptime_seconds"] = millis() / 1000;
  doc["timestamp"] = getISO8601Timestamp();
  
  String body;
  serializeJson(doc, body);
  int code = http.POST(body);
  
  if(code == 200 || code == 201) {
    Serial.println("[NET] Device Health Sent");
  } else {
    Serial.print("[NET] Health Error: "); Serial.println(code);
  }
  
  http.end();
}

// In networkLoop(), add calls:
unsigned long lastBatterySend = 0;
unsigned long lastHealthSend = 0;
const unsigned long BATTERY_INTERVAL = 300000;  // 5 minutes
const unsigned long HEALTH_INTERVAL = 30000;    // 30 seconds

// Inside the main loop:
if (currentMillis - lastBatterySend > BATTERY_INTERVAL) {
  sendBatteryStatus();
  lastBatterySend = currentMillis;
}

if (currentMillis - lastHealthSend > HEALTH_INTERVAL) {
  sendDeviceHealth();
  lastHealthSend = currentMillis;
}
```

---

## Part 10: Admin Panel UI Components Needed

**FOR DEVICE MAINTENANCE ONLY - No Activity or Location Tracking**

### 1. Device Overview Card (Device Condition Only)
- ✅ Battery percentage with color coding (need to charge?)
- ✅ Battery charging status (plugged in?)
- ✅ WiFi signal strength (bars: excellent/good/weak/very weak)
- ✅ GPS satellite count (signal quality: good/weak/no signal)
- ✅ LED/Night reflector status (working/not responding)
- ✅ Last hardware check time
- ❌ NO device online/offline status
- ❌ NO map preview
- ❌ NO location coordinates
- ❌ NO device uptime (privacy)

### 2. User Profile Card (Contact Info for Maintenance)
- ✅ Name
- ✅ Phone number (to contact user: "Device needs charging")
- ✅ Email
- ✅ Emergency contact name & phone (to reach them about device issues)
- ✅ Account status (active/deactivated)
- ✅ Vision type (total/partial blindness)
- ❌ NO location or address
- ❌ NO activity history
- ❌ NO medical notes

### 3. Device Hardware Alert Feed
- Battery low warning (15 days since last low battery alert)
- WiFi weak signal detection
- GPS weak signal detection
- LED malfunction notice
- Sensor health issues
- ❌ NO activity events
- ❌ NO panic button history
- ❌ NO location data

### 4. Device Health Graphs
- Battery trend (last 30 days - shows charging patterns)
- WiFi signal trend (helps diagnose connection issues)
- GPS satellite count trend (helps diagnose GPS issues)
- Battery warnings
- Device offline events
- WiFi weak signal alerts
- Timestamp for each event
- ❌ NO specific locations
- ❌ NO movement details

### 4. Device Health Graph
- Battery trend (last 24 hours)
- WiFi signal trend
- GPS satellite count trend
- Device uptime

### 5. Alert Management
- Display active alerts (non-location based)
- Acknowledge button (admin marks as handled)
- Alert history (device health only)
- Severity indicators

---

## Part 9: Implementation Roadmap

### Immediate (This Week)
- [ ] Add battery monitoring to Arduino code
- [ ] Add device health endpoint to Arduino code
- [ ] Create `/api/battery-status` endpoint in backend
- [ ] Create `/api/device-health` endpoint in backend
- [ ] Add database columns for battery & health

### Short Term (Next Week)
- [ ] Create admin API endpoints for device status queries
- [ ] Create `device_alerts` table and alert logic
- [ ] Build admin dashboard device monitoring card
- [ ] Implement activity feed for device events

### Medium Term (2 Weeks)
- [ ] Add health graphs and trending
- [ ] Implement alert acknowledgment system
- [ ] Add GPS satellite count monitoring
- [ ] Create device offline detection (> 5 min no data)

### Long Term (Ongoing)
- [ ] Automated alert responses (SMS, email)
- [ ] Analytics (device usage patterns, safety metrics)
- [ ] Predictive battery warnings
- [ ] Device firmware update capability

---

## Key Considerations

1. **Privacy**: Never expose device_id to frontend, use serial_number
2. **Real-time**: Use Socket.io for live updates (battery, location, alerts)
3. **Reliability**: Queue alerts if admin is offline
4. **Battery**: Optimize Arduino code to reduce power consumption
5. **GPS**: Handle GPS failures gracefully (use last known location)
6. **WiFi**: Implement reconnection logic with exponential backoff

---

**Status**: ✅ Analysis Complete | 📝 Ready for Implementation
