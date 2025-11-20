# Database Setup Checklist for IoT Connection

## Before Arduino Can Send Data

### Step 1: Device Registration

**In your database, ensure:**

```sql
-- Check device table
SELECT * FROM device WHERE serial_number = 'GL001';

-- If not exists, insert:
INSERT INTO device (serial_number, device_type, manufacturer, model)
VALUES ('GL001', 'smart_cane', 'YourBrand', 'Arduino Uno');

-- Get the device_id
SELECT device_id FROM device WHERE serial_number = 'GL001';
-- Should return: device_id = 63
```

### Step 2: User Assignment

**Link user to device:**

```sql
-- Update user with device_id
UPDATE user SET device_id = 63 WHERE user_id = 5;

-- Verify
SELECT user_id, email, device_id FROM user WHERE user_id = 5;
-- Should show: user_id=5, device_id=63
```

### Step 3: Verify Tables Exist

**Check all required tables:**

```sql
-- Location data
SELECT * FROM location_log LIMIT 1;

-- Sensor events
SELECT * FROM activity_log LIMIT 1;

-- Battery status
SELECT * FROM battery_status LIMIT 1;

-- Alerts/Emergencies
SELECT * FROM alert LIMIT 1;
SELECT * FROM emergency_log LIMIT 1;

-- Device status
SELECT * FROM device_status LIMIT 1;
```

**If tables missing, create them:**

```sql
-- Location Table
CREATE TABLE IF NOT EXISTS location_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  device_id INT NOT NULL,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  speed FLOAT,
  altitude FLOAT,
  accuracy FLOAT,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (device_id) REFERENCES device(device_id),
  INDEX (device_id, timestamp)
);

-- Activity/Sensor Table
CREATE TABLE IF NOT EXISTS activity_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  device_id INT NOT NULL,
  event_type VARCHAR(50),
  payload JSON,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (device_id) REFERENCES device(device_id),
  INDEX (device_id, timestamp)
);

-- Battery Table
CREATE TABLE IF NOT EXISTS battery_status (
  id INT AUTO_INCREMENT PRIMARY KEY,
  device_id INT NOT NULL,
  battery_level INT,
  charging BOOLEAN DEFAULT FALSE,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (device_id) REFERENCES device(device_id),
  INDEX (device_id, timestamp)
);

-- Alert Table
CREATE TABLE IF NOT EXISTS alert (
  alert_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  device_id INT NOT NULL,
  event_type VARCHAR(50),
  status VARCHAR(20),
  triggered_by VARCHAR(50),
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user(user_id),
  FOREIGN KEY (device_id) REFERENCES device(device_id),
  INDEX (device_id, timestamp)
);

-- Emergency Log Table
CREATE TABLE IF NOT EXISTS emergency_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  device_id INT NOT NULL,
  event_type VARCHAR(50),
  status VARCHAR(20),
  triggered_by VARCHAR(50),
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (device_id) REFERENCES device(device_id),
  INDEX (device_id, timestamp)
);

-- Device Status Table
CREATE TABLE IF NOT EXISTS device_status (
  id INT AUTO_INCREMENT PRIMARY KEY,
  device_id INT NOT NULL UNIQUE,
  is_online BOOLEAN DEFAULT TRUE,
  last_seen DATETIME,
  signal_strength INT,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (device_id) REFERENCES device(device_id)
);
```

---

## Pre-Connection Verification

### Checklist:

```
Database Setup:
[ ] Device table has GL001 entry with device_id = 63
[ ] User table linked to device (user.device_id = 63)
[ ] location_log table exists
[ ] activity_log table exists
[ ] battery_status table exists
[ ] alert table exists
[ ] emergency_log table exists
[ ] device_status table exists

All tables have indexes on (device_id, timestamp)

Backend Running:
[ ] npm run dev (terminal shows "Express listening on port 5000")
[ ] No SQL errors in console
[ ] All middleware loaded
[ ] Socket.io ready

Connection Test:
[ ] Can reach backend: ping 192.168.x.x
[ ] Port 5000 open: curl http://localhost:5000
[ ] Database connected: Check backend logs
```

---

## Quick Verification Commands

### Test Backend Endpoint:
```bash
# Send test data
curl -X POST http://localhost:5000/api/location \
  -H "Content-Type: application/json" \
  -d '{
    "device_id": 63,
    "latitude": 14.5995,
    "longitude": 120.9842,
    "speed": 1.2,
    "altitude": 50.5
  }'

# Should return 201 Created with data
```

### Verify Data Stored:
```sql
-- Check if data was stored
SELECT * FROM location_log WHERE device_id = 63 ORDER BY timestamp DESC LIMIT 1;

-- Check all data from device
SELECT COUNT(*) FROM location_log WHERE device_id = 63;
SELECT COUNT(*) FROM activity_log WHERE device_id = 63;
SELECT COUNT(*) FROM battery_status WHERE device_id = 63;
```

### Check Device Status:
```sql
SELECT 
  d.device_id,
  d.serial_number,
  ds.is_online,
  ds.last_seen,
  COUNT(ll.id) as location_count,
  COUNT(al.id) as activity_count,
  COUNT(bs.id) as battery_count
FROM device d
LEFT JOIN device_status ds ON d.device_id = ds.device_id
LEFT JOIN location_log ll ON d.device_id = ll.device_id
LEFT JOIN activity_log al ON d.device_id = al.device_id
LEFT JOIN battery_status bs ON d.device_id = bs.device_id
WHERE d.serial_number = 'GL001'
GROUP BY d.device_id;
```

---

## When Arduino Sends Data

### What Happens:

```
Arduino sends POST to /api/location
      ↓
Backend receives request
      ↓
Extracts: device_id, latitude, longitude, etc.
      ↓
Validates: device_id exists in database
      ↓
Inserts into location_log table
      ↓
Returns: 201 Created + inserted data
      ↓
Arduino receives response (for confirmation)
      ↓
Dashboard queries /api/dashboard/location
      ↓
Frontend displays on map and card
```

### Database After First Data:

```
location_log table:
┌────┬───────────┬──────────┬───────────┬───────────────────┐
│ id │ device_id │ latitude │ longitude │     timestamp     │
├────┼───────────┼──────────┼───────────┼───────────────────┤
│ 1  │    63     │ 14.5995  │ 120.9842  │ 2025-11-20 10:30 │
└────┴───────────┴──────────┴───────────┴───────────────────┘

activity_log table (after sensor event):
┌────┬───────────┬────────────┬─────────────────┬───────────────────┐
│ id │ device_id │ event_type │    payload      │     timestamp     │
├────┼───────────┼────────────┼─────────────────┼───────────────────┤
│ 1  │    63     │ vibration  │ {"intensity":0.8} │ 2025-11-20 10:31 │
└────┴───────────┴────────────┴─────────────────┴───────────────────┘
```

---

## For Your Reference

**Device Info to Use in Arduino:**
```
device_id: 63
serial_number: GL001
server_ip: 192.168.x.x (your local IP)
server_port: 5000
backend_url: http://192.168.x.x:5000
```

**Endpoints Arduino Will Call:**
```
POST /api/location         ← GPS data
POST /api/activity         ← Sensor events
POST /api/battery-status   ← Battery level
POST /api/history          ← Emergency alerts
```

**What Arduino Needs:**
```
Libraries:
  - SIM800L (or GPRS)
  - TinyGPS++
  - ArduinoJson

Hardware:
  - Arduino Uno/Mini
  - GSM Module with SIM card
  - GPS Module
  - Sensors (vibration, etc.)
  - Battery 3.7V or 4xAA
```

---

## You're Ready When:

✅ Device registered in database (device_id = 63)
✅ User linked to device (user.device_id = 63)
✅ All tables exist with proper schema
✅ Backend running and reachable
✅ Test curl commands return 201
✅ Data appears in database
✅ Arduino has GSM connection working
✅ Arduino code has correct IP/device_id

**Then:** Arduino can start sending real data!

---

## No Third-Party Service Needed!

Everything is already built:
- ✅ Backend endpoints exist
- ✅ Database tables ready
- ✅ Frontend displays data
- ✅ Authentication working
- ✅ Real-time updates via Socket.io

You just need Arduino to send data to your endpoints!
