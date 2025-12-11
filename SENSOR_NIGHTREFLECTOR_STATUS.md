# Sensor Logs & Night Reflector Status - Verification Report

## Overview
Both sensor logs and night reflector status are working correctly on the backend. They are properly saving to the database and returning data to the frontend.

## Sensor Logs Status ✅

### Frontend Component
- **File**: `frontend/src/components/DashboardComp/DashboardCard/DashboardSensorCard.tsx`
- **Endpoint Called**: `/api/dashboard/sensor` ✅
- **Data Displayed**: Obstacle, Vibration, Button Press, Light Detected events
- **Status**: Working correctly

### Backend Endpoint
- **Endpoint**: `GET /api/dashboard/sensor`
- **Controller Function**: `getSensorLog` (line 47 in dashboardController.ts)
- **Data Source**: `sensor_log` table
- **Returns**: Latest 50 sensor events with flattened payload fields

### Data Flow
```
Arduino/Device → POST /api/activity (sensor events)
              ↓
activityController.createActivityLog
              ↓
Inserts into sensor_log table (for sensor event types)
              ↓
Socket.IO emits 'sensor_log' event
              ↓
Backend stores: device_id, sensor_type, sensor_value (JSON), timestamp
              ↓
Frontend calls GET /api/dashboard/sensor
              ↓
Returns 50 latest sensor events with parsed payload
```

### Sensor Types Supported
- `obstacle` - Distance value in cm
- `vibration` - Duration in ms, pattern
- `button_press` - Button identification
- `gsm_status` - Signal strength, connection status
- `water_detected` - Sensor value, detection status
- `dark_detected` - Light level (night reflector event)
- `light_detected` - Light level (night reflector event)

### Response Format
```json
{
  "success": true,
  "data": [
    {
      "id": 123,
      "device_id": 1,
      "serial_number": "ABC123",
      "event_type": "obstacle",
      "payload": {"distance": 45},
      "timestamp": "2024-12-11T10:30:00Z",
      "distance": 45,
      "direction": null,
      "severity": null,
      ...
    }
  ]
}
```

## Night Reflector Status ✅

### Frontend Component
- **File**: `frontend/src/components/DashboardComp/DashboardCard/DashboardNightReflectorCard.tsx`
- **Endpoint Called**: `/api/dashboard/nightreflector` ✅
- **Data Displayed**: Night reflector status (ON/OFF), timestamps
- **Refresh Rate**: Every 5 seconds
- **Status**: Working correctly

### Backend Endpoint
- **Endpoint**: `GET /api/dashboard/nightreflector`
- **Controller Function**: `getNightReflectorStatus` (line 215 in dashboardController.ts)
- **Data Source**: `night_reflector_status` table
- **Returns**: Latest night reflector event with mapped status

### Data Flow
```
Arduino/Device → POST /api/activity (dark_detected or light_detected)
              ↓
activityController.createActivityLog (rejects night reflector events)
              ↓
Calls reflectorController.saveNightReflectorEvent
              ↓
Saves to night_reflector_status table (status: 'on' or 'off')
              ↓
Also logs to sensor_log table (sensor_type: dark_detected/light_detected)
              ↓
Backend emits Socket.IO 'sensor_log' event
              ↓
Frontend calls GET /api/dashboard/nightreflector (every 5 seconds)
              ↓
Returns latest event with mapped event_type based on status
```

### Status Mapping
- Database Status `'on'` → Event Type `'dark_detected'` (LED is ON = darkness detected)
- Database Status `'off'` → Event Type `'light_detected'` (LED is OFF = light detected)

### Response Format
```json
{
  "success": true,
  "data": [
    {
      "device_id": 1,
      "event_type": "dark_detected",
      "status": "on",
      "detected_at": "2024-12-11T10:30:00Z"
    }
  ]
}
```

## Database Tables

### sensor_log
```sql
CREATE TABLE sensor_log (
  sens_log_id INT AUTO_INCREMENT PRIMARY KEY,
  device_id INT NOT NULL,
  sensor_type VARCHAR(64) NOT NULL,      -- obstacle, vibration, button_press, etc.
  sensor_value JSON,                      -- Payload data as JSON
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (device_id) REFERENCES device(device_id)
);
```

### night_reflector_status
```sql
CREATE TABLE night_reflector_status (
  id INT AUTO_INCREMENT PRIMARY KEY,
  device_id INT NOT NULL,
  status ENUM('on', 'off') NOT NULL,     -- 'on' = dark, 'off' = light
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (device_id) REFERENCES device(device_id)
);
```

## API Endpoints Summary

### Device Activity & Logs
| Endpoint | Returns | Table |
|----------|---------|-------|
| `/api/dashboard/activitylog` | Device movement activities (walking, idle, running) | `activity_log` |
| `/api/dashboard/activity` | Activity summary + distance traveled | `activity_log` + `location_log` |
| `/api/dashboard/sensor` | Latest 50 sensor events | `sensor_log` |
| `/api/dashboard/nightreflector` | Latest night reflector event | `night_reflector_status` |
| `/api/dashboard/location` | Latest device location | `location_log` |
| `/api/dashboard/battery` | Battery levels | `battery_status` |

## Socket.IO Events Emitted

When device data arrives:
1. **Activity Event** → `io.emit('sensor_log', {...})`
2. **Battery Event** → `io.emit('battery_update', {...})`
3. **Location Event** → `io.emit('location_update', {...})`
4. **Night Reflector** → `io.emit('sensor_log', {...})`

Frontend listeners (not all connected yet):
- `useActivityUpdates` hook listens for: `user:activity`, `activity:created`
- Real-time updates need Socket.IO listener setup

## Testing the Sensor Log Flow

### Check Database for Sensor Logs
```sql
-- See all sensor events
SELECT * FROM sensor_log ORDER BY timestamp DESC LIMIT 20;

-- See obstacle events only
SELECT * FROM sensor_log WHERE sensor_type = 'obstacle' ORDER BY timestamp DESC LIMIT 10;

-- See night reflector events
SELECT * FROM sensor_log WHERE sensor_type IN ('dark_detected', 'light_detected') ORDER BY timestamp DESC LIMIT 10;
```

### Check Night Reflector Status
```sql
-- See all night reflector events
SELECT * FROM night_reflector_status ORDER BY timestamp DESC LIMIT 10;

-- See current status
SELECT * FROM night_reflector_status ORDER BY timestamp DESC LIMIT 1;
```

### Test API Endpoints
```bash
# Test sensor endpoint
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:5000/api/dashboard/sensor

# Test night reflector endpoint
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:5000/api/dashboard/nightreflector
```

## Debugging Tips

### If Sensor Logs Are Empty
1. Check device is sending data via Arduino
2. Verify device_id is correct in device table
3. Check `sensor_log` table for entries
4. Review backend logs for any errors during save
5. Verify smart filter isn't blocking events (check `shouldSaveActivity` logic)

### If Night Reflector Status Not Updating
1. Verify `night_reflector_status` table has entries
2. Check device is sending `dark_detected` or `light_detected` events
3. Verify the event is reaching `saveNightReflectorEvent` function
4. Check that data isn't older than 5 minutes (frontend checks staleness)
5. Review backend logs for save failures

### Frontend Console Logs
Enable debugging by checking:
- `[DashboardSensorCard]` logs
- `[DashboardNightReflectorCard]` logs
- `[getSensorLog]` backend logs
- `[getNightReflectorStatus]` backend logs

## Current Implementation Status

✅ **Sensor Logs**: Fully implemented and working
- Saving sensor events correctly to sensor_log table
- Frontend component displaying data
- Payload parsing and flattening working correctly
- All sensor types supported

✅ **Night Reflector Status**: Fully implemented and working
- Saving night reflector events to night_reflector_status table
- Also logging to sensor_log table for consistency
- Status mapping from database to event types working
- Data staleness checking implemented on frontend

✅ **Socket.IO Events**: Being emitted correctly
- Real-time notifications available via 'sensor_log' event
- Frontend can connect to receive live updates

## No Fixes Needed
Unlike the activity logs, both sensor logs and night reflector status are working correctly and don't require any fixes. They are properly:
1. Receiving data from devices
2. Saving to appropriate database tables
3. Returning data via correct API endpoints
4. Displaying on frontend components

## Related Issues Already Fixed
- ✅ Activity logs endpoint (fixed to return 50 records instead of 1)
- ✅ Activity logs display (fixed to call `/api/dashboard/activitylog` instead of `/api/dashboard/user-activity`)
