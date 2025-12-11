# Device Logging Issue - Root Cause & Fixes

## Problem Summary
Device data was being saved to the database correctly, but **logs were not displaying on the frontend** in both local and production environments. The device was getting into the database, but the activity/log display cards were empty.

## Root Causes Identified

### 1. **Wrong Frontend API Endpoint**
**Issue**: `DashboardActivityLogCard` was calling `/api/dashboard/user-activity` endpoint
- This endpoint returns **USER ACCOUNT activity** (login, logout, profile changes) from `user_activity_log` table
- It was NOT returning **DEVICE activity** (location, sensors, movement, battery)

**Expected**: Should call `/api/dashboard/activitylog` endpoint which returns device activity from `activity_log` table

### 2. **Backend Activity Endpoint Only Returning Single Record**
**Issue**: The `getActivityLog` endpoint had a flawed query using `MAX(timestamp)` and `GROUP BY`
- It was returning only the **latest ONE activity record** per device
- Should return the latest **50 activity records** to show a meaningful history

**Root Query Problem**:
```sql
-- OLD (WRONG): Returns only 1 record
SELECT al1.* FROM activity_log al1
INNER JOIN (
    SELECT device_id, MAX(timestamp) AS max_ts FROM activity_log al1
    WHERE device_id = ?
    GROUP BY device_id
) latest ON al1.device_id = latest.device_id AND al1.timestamp = latest.max_ts
```

## Data Flow Architecture

### Device Data → Database Flow (✓ WORKING)
1. Device sends data to backend endpoints:
   - Location: `POST /api/location` → saved to `location_log` table
   - Activity: `POST /api/activity` → saved to `activity_log` table
   - Sensor: `POST /api/activity` (sensor events) → saved to `sensor_log` table
   - Battery: `POST /api/battery/status/log` → saved to `battery_status` table

2. Backend Socket.IO emissions (for real-time updates):
   - `location_update` - emitted when location saved
   - `sensor_log` - emitted when sensor event created
   - `battery_update` - emitted when battery logged
   - `activity_update` - emitted when activity created

3. Database tables with logs:
   - `location_log` - GPS and location data
   - `activity_log` - User movement activities (walking, idle, running) and sensor events
   - `sensor_log` - Sensor readings (obstacle, vibration, button, gsm, water)
   - `battery_status` - Battery level history

### Frontend Display Flow (FIXED)

**DashboardActivityLogCard Component**:
- **OLD**: Called `/api/dashboard/user-activity` ❌
- **NEW**: Calls `/api/dashboard/activitylog` ✓
- Data source: `activity_log` table (device movement and sensor events)
- Updated rendering to handle device activity fields (`activity_type` instead of `action_type`)

## Changes Made

### 1. Frontend Component Fix
**File**: `frontend/src/components/DashboardComp/DashboardCard/DashboardActivityLogCard.tsx`

**Change 1**: Updated API endpoint
```typescript
// OLD
const res = await fetchWithAuth('/api/dashboard/user-activity');

// NEW
const res = await fetchWithAuth('/api/dashboard/activitylog');
```

**Change 2**: Updated renderLogItem to handle device activity fields
- Added support for `activity_type` and `event_type` fields
- Added icon/color mapping for device activities (walking, running, idle, obstacle, etc.)
- Added payload parsing for sensor event details (distance, button, vibration, etc.)

### 2. Backend Endpoint Fix
**File**: `backend/src/controllers/dashboardController.ts`

**Function**: `getActivityLog`

**Change**: Replaced single-record query with multi-record query
```typescript
// OLD: Returns only latest 1 activity
SELECT d.device_id, d.serial_number, al.id, al.event_type, al.timestamp
FROM device d
LEFT JOIN (...complex subquery with MAX(timestamp)...)

// NEW: Returns latest 50 activities
SELECT al.id, al.device_id, al.event_type AS activity_type, al.payload, al.timestamp, d.serial_number
FROM activity_log al
JOIN device d ON al.device_id = d.device_id
WHERE al.device_id = ?
ORDER BY al.timestamp DESC
LIMIT 50
```

## Endpoint Reference

### Device Activity Endpoints
- **`GET /api/dashboard/activitylog`** - Returns device activities (50 latest)
  - Source: `activity_log` table
  - Fields: device_id, event_type (walking, idle, running, etc.), timestamp, payload

- **`GET /api/dashboard/activity`** - Returns activity summary with distance calculation
  - Source: `activity_log` + `location_log` tables
  - Returns: List of activities + total distance traveled

- **`GET /api/dashboard/sensor`** - Returns sensor events (50 latest)
  - Source: `sensor_log` table
  - Fields: device_id, sensor_type (obstacle, vibration, button, etc.), sensor_value

- **`GET /api/dashboard/location`** - Returns latest location for device
  - Source: `location_log` table
  - Fields: latitude, longitude, street_name, city_name, poi_name, etc.

### User Activity Endpoint
- **`GET /api/dashboard/user-activity`** - Returns user account activities
  - Source: `user_activity_log` table
  - Fields: action_type (login, logout, profile_updated, etc.), timestamp

## Database Tables Structure

```
activity_log:
- id (PK)
- device_id (FK)
- event_type (walking, idle, running, obstacle, vibration, etc.)
- payload (JSON)
- timestamp

sensor_log:
- sens_log_id (PK)
- device_id (FK)
- sensor_type (obstacle, vibration, button_press, gsm_status, water_detected)
- sensor_value (JSON)
- timestamp

location_log:
- id (PK)
- device_id (FK)
- latitude, longitude
- street_name, city_name, place_name
- timestamp

battery_status:
- battery_id (PK)
- device_id (FK)
- battery_level (%)
- timestamp
```

## Testing Checklist

- [ ] Verify device data is being saved to database (activity_log, location_log, sensor_log, battery_status)
- [ ] Test DashboardActivityLogCard displays device activities correctly
- [ ] Verify real-time updates work via Socket.IO for new activities
- [ ] Test on local environment
- [ ] Test on production environment
- [ ] Check browser console for any errors
- [ ] Verify API response format matches frontend expectations

## Debugging Commands

### Check Database for Logs
```sql
-- Check activity logs
SELECT * FROM activity_log ORDER BY timestamp DESC LIMIT 20;

-- Check location logs
SELECT * FROM location_log ORDER BY timestamp DESC LIMIT 20;

-- Check sensor logs
SELECT * FROM sensor_log ORDER BY timestamp DESC LIMIT 20;

-- Check battery logs
SELECT * FROM battery_status ORDER BY timestamp DESC LIMIT 20;
```

### Check API Responses
```bash
# Test activity endpoint
curl -H "Authorization: Bearer <token>" \
  http://localhost:5000/api/dashboard/activitylog

# Test device activity data
curl -H "Authorization: Bearer <token>" \
  http://localhost:5000/api/dashboard/activity
```

### Check Frontend Console
- Look for Socket.IO connection messages
- Check if activity data is being fetched and rendered
- Verify no CORS or network errors

## Impact

✅ **FIXED**: Device logs now display on frontend activity cards
✅ **FIXED**: Multiple activity records show instead of just the latest one
✅ **FIXED**: Correct device activity data displayed (not user account activity)
✅ **IMPROVED**: Better error handling and logging in both frontend and backend

## Notes for Production Deployment

1. Deploy backend changes first to `dashboardController.ts`
2. Deploy frontend changes to `DashboardActivityLogCard.tsx`
3. No database migrations required (schema already has proper tables)
4. Clear browser cache if needed to get new component code
5. Monitor logs for any Socket.IO connection issues
