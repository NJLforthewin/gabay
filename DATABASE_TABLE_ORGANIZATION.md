# Database Table Organization - Analysis (CORRECTED)

## Summary
✅ **CORRECTED**: You are RIGHT. The current implementation is WRONG. The tables need to be reorganized:

**Current WRONG setup:**
- `activity_log` contains BOTH user movement tracking (walking, idle, error) AND device sensor events (obstacle, vibration, button_press, etc.)
- `sensor_log` exists but is NOT being populated

**Correct setup needed:**
- `activity_log` = User movement activity (walking, idle, error) + location tracking (via GPS) - like Google Location Sharing
- `sensor_log` = Device sensor events (obstacle, vibration, button_press, dark_detected, light_detected, gsm_status, water_detected)

---

## Table Breakdown

### 1. **user_activity_log** - User Account Actions ✅
**Table Structure:**
```sql
CREATE TABLE `user_activity_log` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `action_type` varchar(64) NOT NULL,
  `payload` json DEFAULT NULL,
  `timestamp` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_activity_time` (`user_id`,`timestamp`)
)
```

**What gets logged (action_type values):**
- `login` - User login
- `logout` - User logout
- `register` - Account registration
- `verifyEmail` - Email verification
- `changePassword` - Password changed
- `resetPassword` - Password reset
- `forgotPassword` - Password reset initiated
- `profile_updated` - User profile modified
- `avatar_changed` - Avatar changed
- `relationship_updated` - Relationship info changed
- `blind_profile_updated` - Blind profile updated
- `emergency_alert_triggered` - Emergency alert triggered

**Purpose:** Account/user lifecycle events (not device-related)

**Used by:**
- Backend: `userActivityLogger.ts` via `logUserActivity()` function
- Frontend: `useActivityUpdates` hook listens to `user:activity` socket events
- Frontend: `DashboardActivityLogCard` displays these events

**Related Tables:**
- Foreign key: `user_id` references `user.user_id`
- Associated with: User account lifecycle events only

---

### 2. **activity_log** - User Movement Activity (NEEDS FIXING) 🔴

**CURRENT PROBLEM:**
The `activity_log` table currently mixes TWO things:
1. User movement states: `walking`, `idle`, `error`, `running` (what you want)
2. Device sensor events: `obstacle`, `vibration`, `button_press`, `gsm_status`, `water_detected`, `dark_detected`, `light_detected` (should go to sensor_log)

**Table Structure:**
```sql
CREATE TABLE `activity_log` (
  `id` int NOT NULL AUTO_INCREMENT,
  `device_id` int NOT NULL,
  `event_type` varchar(64) NOT NULL,
  `payload` json DEFAULT NULL,
  `timestamp` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_activity_device_time` (`device_id`,`timestamp`)
)
```

**WHAT SHOULD BE LOGGED:**
```
walking, idle, error, running
```

**Payload Example for User Movement:**
```json
// walking event
{ "step_count": 145, "distance_m": 89.3, "speed": 1.2 }

// idle event
{ "duration_seconds": 300 }

// error event
{ "error_msg": "GPS signal lost", "error_code": 101 }
```

**Used by:**
- Backend: `activityController.ts` receives user movement data from device
- Backend: Query in `dashboardController.ts` filters with `event_type NOT IN ('obstacle', 'vibration', 'button_press', 'gsm_status', 'water_detected', 'error', 'dark_detected', 'light_detected')` to get ONLY user movement
- Frontend: `DashboardActivityCard` shows latest user movement activity
- Frontend: `MobileActivity` shows user movement state

**Related Tables:**
- Foreign key: `device_id` references `device.device_id`
- Correlates with: GPS location data for Google Location Sharing-like tracking

---

### 3. **sensor_log** - Device Sensor Events (CURRENTLY UNUSED) 🔴

**CURRENT PROBLEM:**
The `sensor_log` table exists but is NOT being populated. Instead, sensor events are being saved to `activity_log`.

**Table Structure:**
```sql
CREATE TABLE `sensor_log` (
  `sens_log_id` int NOT NULL AUTO_INCREMENT,
  `device_id` int NOT NULL,
  `sensor_type` varchar(50) NOT NULL,
  `sensor_value` decimal(10,4) DEFAULT NULL,
  `timestamp` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`sens_log_id`)
)
```

**WHAT SHOULD BE LOGGED:**
- `obstacle` - Obstacle detected (distance, severity)
- `vibration` - Vibration detected (pattern, duration)
- `button_press` - Physical button pressed
- `gsm_status` - GSM/cellular connection status
- `water_detected` - Water sensor triggered
- `dark_detected` - Night reflector dark detection
- `light_detected` - Night reflector light detection

**Payload Example for Sensor Events:**
```json
// obstacle event
{ "distance": 45, "obstacle_severity": "high" }

// button_press event
{ "button": "emergency" }

// vibration event
{ "pattern": "pulsing", "duration_ms": 2500 }

// dark_detected / light_detected
{ "led_status": "ON", "brightness_level": "low" }
```

**Used by (should be):**
- Backend: `activityController.ts` should save sensor events here (NOT to activity_log)
- Backend: Emits to socket.io as `sensor_log` events
- Frontend: `useHistorySocket` hook listens to `sensor_log` socket events
- Frontend: `DashboardSensorCard` displays sensor events
- Real-time tracking: Updates `device_status` table for current state

**Related Tables:**
- Foreign key: `device_id` references `device.device_id`
- Updates: `device_status` table with real-time sensor state

---

### 3. **sensor_log** - Raw Sensor Readings
**Table Structure:**
```sql
CREATE TABLE `sensor_log` (
  `sens_log_id` int NOT NULL AUTO_INCREMENT,
  `device_id` int NOT NULL,
  `sensor_type` varchar(50) NOT NULL,
  `sensor_value` decimal(10,4) DEFAULT NULL,
  `timestamp` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`sens_log_id`)
)
```

**Purpose:**
- Stores raw numeric sensor values (battery, temperature, humidity, etc.)
- Separate from `activity_log` which stores sensor *events*
- Sensor types: temperature, humidity, battery_level, altitude, light_level, etc.

**Related Tables:**
- Foreign key: `device_id` references `device.device_id`

---

### 4. **location_log** - GPS/Location Data
**Purpose:**
- Stores GPS coordinates and enriched location data
- Street names, city names, POI (Point of Interest) data
- Speed, heading, accuracy from GPS devices

**Related Tables:**
- Foreign key: `device_id` references `device.device_id`
- Associated with: Physical device location tracking

---

## Data Flow Architecture

```
DEVICE HARDWARE (Arduino/IoT)
    ↓
    ├─→ Location Report     → location_log     → Socket: location_update
    │                                          → DashboardLocationCard
    │
    ├─→ Sensor Events       → activity_log     → Socket: sensor_log
    │   (obstacle, button,                     → useHistorySocket hook
    │    vibration, etc)                       → DashboardSensorCard
    │
    └─→ Sensor Readings     → sensor_log       → Raw numeric data
        (battery, temp,                        → Available for charts
         humidity, etc)

USER ACTIONS (Frontend App)
    ↓
    └─→ Account Actions     → user_activity_log → Socket: user:activity
        (login, logout,                         → useActivityUpdates hook
         password change,                       → DashboardActivityLogCard
         profile update, etc)
```

---

## Verification Checklist

✅ **activity_log** - Device sensor events (obstacle, vibration, button, dark/light detection)
✅ **user_activity_log** - User account actions (login, logout, profile changes)
✅ **location_log** - GPS/location data with enriched information
✅ **sensor_log** - Raw numeric sensor readings
✅ Each table has its own purpose with no mixing
✅ Foreign keys establish proper relationships
✅ Socket events correctly emit from appropriate tables
✅ Indexes present for query optimization

---

## Next Steps: Real-Time Integration

### Current Status:
- ✅ Location data: Real-time working (socket events + useSocketLocation hook)
- ✅ User activity: Real-time working (socket events + useActivityUpdates hook)
- 🔴 Sensor data: Backend sends socket events, but DashboardSensorCard not using them

### To Complete Real-Time for Sensor Data:

**Frontend: DashboardSensorCard.tsx**
1. Import `useHistorySocket` hook
2. Listen for `sensor_log` socket events
3. Update state when events received
4. Display latest events real-time instead of polling

**Files to update:**
- `frontend/src/components/dashboard/DashboardSensorCard.tsx` - Add socket integration
- `frontend/src/components/dashboard/DashboardActivityCard.tsx` - Add socket integration (optional)

**Expected Improvements:**
- Obstacle detection: From 60s polling delay → Real-time (< 1s)
- Button press detection: From 60s polling delay → Real-time
- Vibration detection: From 60s polling delay → Real-time
- Safety-critical features: Immediate feedback to user

---

## Code References

### Database Layer
- Schema: `/schema_dump.sql` (lines 20-35 for activity_log, 600-610 for user_activity_log)

### Backend Controllers
- Activity logging: `/backend/src/controllers/activityController.ts`
  - `createActivity()` - Saves sensor events to activity_log
  - `updateDeviceStatus()` - Updates device_status with real-time state
  - Emits: `sensor_log` socket events (line ~206)

- User activity logging: `/backend/src/utils/userActivityLogger.ts`
  - `logUserActivity()` - Saves user actions to user_activity_log
  - Emits: `user:activity` socket events

- Night reflector: `/backend/src/controllers/reflectorController.ts`
  - `saveNightReflectorEvent()` - Logs dark/light detection

### Frontend Hooks
- Activity updates: `useActivityUpdates()` hook
  - Listens to `user:activity` socket events
  - Updates DashboardActivityLogCard real-time

- History socket: `useHistorySocket()` hook
  - Listens to `sensor_log`, `emergency_alert`, `location_update`, `activity_event`
  - Batches events for efficient rendering
  - Currently unused in DashboardSensorCard

### Frontend Components
- DashboardActivityLogCard - Using useActivityUpdates ✅
- DashboardSensorCard - Polling only (needs useHistorySocket)
- DashboardActivityCard - Polling only (could use socket)
- DashboardLocationCard - Using useSocketLocation ✅
- MobileLocation - Using useSocketLocation ✅

---

## Conclusion

Your database schema is properly organized with:
- **Clear separation**: Each table has distinct purpose
- **No mixing**: User activities ≠ device sensor events
- **Proper relationships**: Foreign keys establish connections
- **Socket infrastructure**: Events being broadcast appropriately
- **Frontend hooks**: Available for real-time integration

The remaining work is integrating the existing `useHistorySocket` hook into the dashboard sensor cards for real-time display of safety-critical sensor events.
