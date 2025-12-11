# GPS → Activity Detection Flow Analysis

## Executive Summary

After analyzing the codebase, I've discovered a **critical gap**: The backend code expects the **device** to send pre-classified activity events (walking/idle/running/error), but **the code doesn't show any backend logic to classify activity types from GPS speed**.

### Key Findings:
- ✅ Location tracking works (GPS → location_log)
- ✅ Event routing works (activities → activity_log, sensors → sensor_log)
- ✅ Speed is calculated and stored in location_log
- ❌ **No backend logic determines if speed = "walking" vs "idle" vs "running"**
- ❌ Activity type must come FROM THE DEVICE

---

## 1. GPS Location Flow (WORKING ✅)

### Device Sends GPS Data
Device sends HTTP POST to `/api/location/create` with:
```json
{
  "device_id": 118,
  "latitude": 14.5995,
  "longitude": 120.9842,
  "altitude": 25.5,
  "speed": 1.2,
  "heading": 45,
  "accuracy": 8,
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### Backend Processing (locationController.ts)

**Step 1: Smart Filter** (Lines 280-340)
- Calculates distance moved since last location using Haversine formula
- Decides whether to save based on DISTANCE_THRESHOLD_METERS
- Default: save if moved ≥ 5m or ≥ 30 minutes elapsed
```typescript
const distanceMoved_m = haversineDistance(...);
if (distanceMoved_m >= DISTANCE_THRESHOLD_METERS || minutesSinceLast >= HEARTBEAT_THRESHOLD_MINUTES) {
    shouldSave = true;
}
```

**Step 2: Reverse Geocoding** (Lines 341-410)
- If saving, enriches location with street name, city, POI data
- Calls Nominatim for address lookup
- Finds nearest POI within 2km radius

**Step 3: Map Matching** (Lines 444-490)
- Calls Mapbox Map Matching API to snap GPS to roads
- Returns waypoints array showing road-snapped path
- This ensures marker follows roads on map

**Step 4: Database Insert** (Lines 491-541)
```sql
INSERT INTO location_log (
    device_id, latitude, longitude, altitude, speed, heading, accuracy,
    street_name, city_name, place_name, context_tag,
    poi_name, poi_type, poi_distance_m,
    timestamp
) VALUES (?, ?, ?, ...)
```

**Step 5: Socket.io Broadcast** (Lines 550-568)
Emits location_update event with:
- device_id, serial_number
- latitude, longitude
- waypoints (road-snapped path)
- street_name, city_name, place_name
- poi information
- **_is_saved**: whether location was filtered
- **_filter_reason**: why (distance/heartbeat)

**Step 6: Return Response** (Lines 570-585)
```json
{
  "message": "Location saved",
  "log_id": 12345,
  "saved": true,
  "device_id": 118,
  "latitude": 14.5995,
  "longitude": 120.9842,
  "_debug": {
    "distanceMoved_m": "45.3m",
    "minutesSinceLast": "2.15min",
    "reason": "Movement detected (45.3m)"
  }
}
```

### Frontend Display (Location.tsx)

**Location.tsx** (Lines 200-450+):
- Uses Socket.io to listen for `location_update` events
- Receives location with waypoints
- Animates marker position smoothly using waypoints
- Marker should follow road-snapped path

**Map Features:**
```typescript
const animateMarkerPosition = (
  marker: mapboxgl.Marker,
  startLat, startLng,
  endLat, endLng,
  duration = 1200,
  waypoints?: Array<{ latitude: number; longitude: number; bearing?: number }>
) => {
  // Smoothly animate marker along waypoints path
  // Should follow roads if waypoints provided
}
```

**Result:** 
- ✅ Map shows device location
- ✅ Marker should follow roads (via waypoints)
- ✅ Location updates in real-time via Socket.io

---

## 2. Activity Event Flow (PARTIALLY WORKING)

### What Happens Now

**Device sends activity event:**
```json
{
  "device_id": 118,
  "event_type": "walking",
  "payload": { "step_count": 42, "distance": 15.5 }
}
```

**Backend receives in createActivityLog** (activityController.ts:154-250)

**Step 1: Event Type Check** (Lines 165-180)
- Rejects `dark_detected`, `light_detected` (go to reflectorController)
- Everything else continues

**Step 2: Smart Filter** (Lines 187-193)
- Checks if same event happened < 2 seconds ago
- Debounces duplicate events
- Uses `shouldSaveActivity()` from smartFilters.ts

**Step 3: Event Routing** (Lines 212-230)
```typescript
const sensorEventTypes = ['obstacle', 'vibration', 'button_press', 'gsm_status', 'water_detected'];
const isUserMovement = !sensorEventTypes.includes(event_type);

if (isUserMovement) {
    // activity_log ← walking, idle, running, error
    INSERT INTO activity_log (device_id, event_type, payload, timestamp) ...
} else {
    // sensor_log ← obstacle, vibration, button_press, etc
    INSERT INTO sensor_log (device_id, sensor_type, sensor_value, timestamp) ...
}
```

**Step 4: Socket.io Broadcast**
Emits `sensor_log` event with activity data

**Step 5: Database Insert**
Stores event in activity_log (for user movement)

### Frontend Display

**DashboardActivityCard.tsx** (Lines 26-60)
```typescript
const fetchActivity = async () => {
  const res = await fetchWithAuth('/api/dashboard/activity');
  return await res.json(); // Returns latest activity
};
```

Displays latest activity with icon:
- 🚶 Walking
- ⏸️ Idle
- 🏃 Running
- ⚠️ Error

### Current Issue

**The Problem:** 
- Backend expects device to send `event_type: "walking"`
- But how does device DETERMINE it's walking vs idle vs running?
- **Code shows NO backend logic to calculate this from GPS speed**

---

## 3. Missing Piece: Activity Classification

### What's NOT in the Code

❌ **No backend function to determine activity type from speed**

I searched for:
- `detectActivity()` → NOT FOUND
- `classifyActivity()` → NOT FOUND
- `determineActivity()` → NOT FOUND
- Activity classification by speed thresholds → NOT FOUND

### What I Found Instead

Only utility for speed CALCULATION (gpsUtils.ts:71-84):
```typescript
export function calculateSpeed(
  lat1, lon1, lat2, lon2,
  time1: Date,
  time2: Date
): number {
  const distance = calculateDistance(lat1, lon1, lat2, lon2);
  const timeDiff = (time2.getTime() - time1.getTime()) / 1000 / 3600; // hours
  return distance / 1000 / timeDiff; // km/h
}
```

**This calculates speed but does NOT classify activity type.**

---

## 4. Two Possible Architectures

### Option A: Device Classifies (Current Design)

**Device firmware:**
1. Receives GPS coordinates
2. Calculates speed between waypoints
3. Applies classification logic:
   - Speed 0 m/s → "idle"
   - Speed 0.5-2.0 m/s → "walking"
   - Speed 2.0-5.0 m/s → "running"
   - GPS lost → "error"
4. Sends HTTP POST with `event_type: "walking"` to backend

**Backend:**
- Just receives and stores pre-classified event
- No calculation needed

**Pros:**
- ✅ Lightweight backend
- ✅ Activity classification happens on device (low latency)
- ✅ Works offline if device has local storage

**Cons:**
- ❌ Device must have complex logic
- ❌ Different devices might classify differently
- ❌ Can't recalibrate from backend

### Option B: Backend Classifies (NOT IMPLEMENTED)

**Device firmware:**
1. Only sends GPS speed value: `speed: 1.2` (m/s)

**Backend:**
1. Receives GPS speed
2. Applies classification:
   ```typescript
   if (speed === 0) activity = 'idle';
   else if (speed < 2) activity = 'walking';
   else if (speed < 5) activity = 'running';
   else activity = 'error'; // impossible speed
   ```
3. Stores activity event

**Pros:**
- ✅ Consistent classification
- ✅ Easy to adjust thresholds

**Cons:**
- ❌ Backend must calculate from GPS
- ❌ Requires location history
- ❌ More processing

---

## 5. Current Implementation Verdict

Based on code analysis:

**The system expects Option A (Device Classifies)**

Evidence:
1. `createActivityLog()` expects `event_type: "walking"`
2. No backend logic to determine activity type
3. Only speed CALCULATION in gpsUtils, no classification
4. Dashboard just displays whatever `event_type` is received

**BUT:** The Arduino device firmware is NOT in this repository. The actual classification logic must be in the device code.

---

## 6. How Dashboard Works (END-TO-END)

```
Device                        Backend                Frontend
────────────────────────────────────────────────────────────────

1. Send GPS speed             
   speed: 1.2 m/s ────────→ location_log stores
                            ✓ Speed value in DB
                            ✓ Emits location_update
                                     ↓
                                     
2. Send activity event               
   "walking" ─────────────→ activity_log stores
                            ✓ Event type
                            ✓ Emits activity event
                                     ↓
                            
                                     DashboardActivityCard
                                     fetches /api/dashboard/activity
                                     ↓
                                     Shows latest activity
                                     🚶 Walking
```

### Dashboard Query (dashboardController.ts:570-615)

```sql
SELECT id, device_id, event_type, payload, timestamp
FROM activity_log
WHERE device_id = ?
ORDER BY timestamp DESC
LIMIT 10
```

Maps each row:
```typescript
{
  event_type: 'walking',
  payload: { step_count: 42, distance: 15.5 },
  timestamp: '2024-01-15T10:30:00Z',
  displayText: '🚶 Walking: 42 steps'  // Formatted for UI
}
```

### Frontend Display

**DashboardActivityCard.tsx:**
```jsx
const latestActivity = act[0]; // First item in array
const activity = latestActivity?.event_type || 'Unknown';

<Typography>{activity}</Typography> // Shows "walking", "idle", etc.
```

---

## 7. Location Map Features

### Map Following (Location.tsx:230-260)

```typescript
function animateMarkerPosition(
  marker,
  startLat, startLng, endLat, endLng,
  duration = 1200,
  deviceKey,
  waypoints // ← Road-snapped waypoints from Mapbox
) {
  // Animate marker along waypoints path
  // Should follow roads
}
```

**Result:**
- ✅ Marker animates smoothly
- ✅ Follows road path (if Mapbox API works)
- ✅ Speed of animation ≈ 1200ms for typical distance

### Real-time Updates

Socket.io listener receives location updates and:
1. Updates device position
2. Animates marker to new location
3. Re-centers map if needed
4. Updates info panel with latest GPS data

---

## 8. Current Problems & Verification Checklist

### ✅ What's Working

- [x] GPS location tracking to database
- [x] Speed calculation from GPS waypoints
- [x] Event routing (activity_log vs sensor_log)
- [x] Socket.io real-time updates
- [x] Map marker animation
- [x] Dashboard display of activities
- [x] Reverse geocoding for address enrichment
- [x] Map matching to snap to roads

### ❌ What's Missing

- [ ] **Activity classification logic** - How does system determine walking vs idle?
- [ ] Device firmware code - Where is activity classification actually happening?
- [ ] Test with real device walking/running/idle to verify classification works

### 🔴 Critical Questions

1. **Where does "walking" vs "idle" classification happen?**
   - In Arduino device firmware? (Not in this repo)
   - Should it be in backend? (Code doesn't have it)

2. **What are the speed thresholds?**
   - Idle: speed == 0?
   - Walking: 0 < speed < 2 m/s?
   - Running: speed >= 2 m/s?
   - Error: GPS lost?

3. **How often does device send activity events?**
   - On every GPS update?
   - Only when activity changes?
   - Debounced to prevent duplicates?

---

## 9. Recommended Next Steps

### 1. Find Device Firmware Code
- Look for Arduino/ESP32 code
- Search for activity classification logic
- Identify speed thresholds used

### 2. Verify Device Sends Activity Events
- Power on device
- Monitor network traffic for POST requests to `/api/activity/create`
- Verify `event_type` values in payload

### 3. Test Activity Detection
- Walk slowly with device → Should log "walking" events
- Stand still → Should log "idle" events
- Run/jog → Should log "running" events
- Check activity_log for results

### 4. Verify Dashboard Display
- Navigate to Dashboard → Activity Card
- Should show 🚶 Walking, ⏸️ Idle, 🏃 Running

### 5. Monitor Location Map
- Go to Location page
- Watch marker follow device movement
- Should follow roads via map matching
- Verify smooth animation

### 6. Create Backend Fallback (Optional)
If device isn't sending activity, add backend classification:
```typescript
// In locationController.ts createLocation()
const speed = req.body.speed || 0;
let activityType = 'idle';
if (speed > 0.5) activityType = 'walking';
if (speed > 3.0) activityType = 'running';

// Then create activity event:
await createActivityLog({
  device_id, 
  event_type: activityType,
  payload: { speed }
});
```

---

## 10. Test Results Summary

### Recent Tests Completed ✅
- **Routing Logic:** 11/11 PASSED (activity vs sensor separation works)
- **Dashboard Display:** Works (test data displayed correctly)
- **Database Schema:** Fixed (JSON support for sensor_value)

### Tests Needed
- [ ] Real device GPS → Activity classification
- [ ] Speed threshold calibration
- [ ] Map marker following road path
- [ ] Activity event frequency optimization

---

## Conclusion

**The GPS → Activity detection flow is DESIGNED correctly but relies on the DEVICE to send pre-classified activity events.** The backend correctly:
- ✅ Stores GPS speed and location
- ✅ Routes activities to activity_log
- ✅ Displays activities on dashboard

**However, the critical piece—determining what speed = "walking" vs "idle"—must be implemented in the device firmware, which is NOT in this repository.**

**Action Required:** Find device firmware code to verify activity classification logic exists and is working correctly.

