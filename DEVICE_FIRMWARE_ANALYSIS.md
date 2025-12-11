# Device Firmware Analysis: Missing Activity Classification

## Critical Finding: **DEVICE DOES NOT SEND ACTIVITY EVENTS**

After reviewing the device firmware code (Arduino ESP32), I discovered:

### ✅ What Device DOES Send

**Every 5 seconds:**
- `/api/location` - GPS location with speed, heading, altitude
  ```json
  {
    "device_id": 118,
    "latitude": 14.5995,
    "longitude": 120.9842,
    "altitude": 25.5,
    "speed": 1.2,  // ← Speed in km/h
    "heading": 45,
    "accuracy": 10
  }
  ```

**Every 1 second (if distance changes > 5cm):**
- `/api/activity` with `event_type: "obstacle"`
  ```json
  {
    "device_id": 118,
    "event_type": "obstacle",
    "payload": { "distance": 45, "severity": "normal" }
  }
  ```

**Every 10 seconds (if LDR crosses threshold):**
- `/api/activity` with `event_type: "dark_detected"` or `"light_detected"`
  ```json
  {
    "device_id": 118,
    "event_type": "dark_detected",
    "payload": { "ldr_value": 1500, "led_status": "ON" }
  }
  ```

### ❌ What Device DOES NOT Send

**MISSING from firmware (lines 1-600):**
- NO `event_type: "walking"`
- NO `event_type: "idle"`
- NO `event_type: "running"`
- NO `event_type: "error"`

**No activity classification logic anywhere in code:**
- No speed thresholds
- No activity state machine
- No event generation based on speed
- No error handling for GPS loss

### Device Sending Summary

```
Timeline of Device Events:
├─ Every 5 sec:  POST /api/location        ← Speed data
├─ Every 1 sec:  POST /api/activity        ← Obstacle events
└─ Every 10 sec: POST /api/activity        ← Night events (dark/light)

MISSING: Activity events (walking/idle/running/error) based on speed
```

---

## Solution: Backend Implements Activity Classification

**Since device only sends speed (via location), backend must:**

1. **Intercept location data** in `locationController.ts`
2. **Classify activity type** based on speed:
   - `sharedSpeed = 0` → `"idle"`
   - `0.5 ≤ sharedSpeed < 3` → `"walking"` 
   - `sharedSpeed ≥ 3` → `"running"`
   - GPS invalid → `"error"`
3. **Create activity event** by calling `/api/activity` endpoint

### Implementation Flow

```
Device sends:                   Backend:                 Frontend:
POST /api/location ───────────→ Extract speed ────┐
  speed: 1.2 km/h               Classify activity │
                                POST /api/activity │
                                  event_type:      │
                                  "walking" ──────→ activity_log
                                                   
                                Socket.io emit ──→ Dashboard displays
                                  🚶 Walking
```

---

## Speed Thresholds (Proposed)

These should be calibrated with real testing:

| Activity | Speed Range | Notes |
|----------|------------|-------|
| `idle` | = 0 m/s | Standing still, no movement |
| `walking` | 0.5 - 3.0 m/s | ~1.8 - 10.8 km/h (normal walking) |
| `running` | ≥ 3.0 m/s | ~10.8+ km/h (jogging/running) |
| `error` | Invalid GPS | GPS signal lost or accuracy poor |

### Speed Conversions
- Device sends speed in **km/h** from `gps.speed.kmph()`
- 1 m/s = 3.6 km/h
- Walking speed: ~1.4 m/s = 5 km/h
- Running speed: ~4 m/s = 14.4 km/h

---

## Implementation Steps

### Step 1: Modify locationController.ts
Add activity classification logic after location is saved

### Step 2: Create Activity Creation Helper
Function to convert speed to activity type and POST to `/api/activity`

### Step 3: Add Debouncing
Use smartFilters.ts to prevent activity event spam (2 sec min between same type)

### Step 4: Handle GPS Loss
If GPS invalid, create `"error"` activity event

### Step 5: Test with Real Movement
Walk/run with device, verify activity_log receives correct types

---

## Code Implementation Plan

### Modified Sequence:

```
createLocation(req) {
  // Existing: Save to location_log
  
  // NEW: Classify activity from speed
  if (shouldSave) {
    const speed_mps = location.speed; // km/h
    const speed_ms = speed_mps / 3.6;  // Convert to m/s
    
    let activityType = 'idle';
    if (speed_ms > 0.5) activityType = 'walking';
    if (speed_ms >= 3.0) activityType = 'running';
    
    // NEW: Create activity event
    await createActivityLog({
      device_id,
      event_type: activityType,
      payload: { speed: speed_mps }
    });
  }
}
```

---

## Why This Makes Sense

1. **Device already sends speed** - No firmware changes needed
2. **Backend has data** - Can calculate activity type
3. **Consistent classification** - All devices use same logic
4. **Easy to calibrate** - Adjust speed thresholds in backend
5. **Matches architecture** - Backend already receives activity events

---

## Testing Strategy

### Test 1: Idle Activity
1. Power on device
2. Keep stationary for 30 seconds
3. Verify `activity_log` has `event_type: "idle"` entries
4. Check dashboard shows ⏸️ Idle

### Test 2: Walking Activity
1. Walk slowly (normal pace) for 1 minute
2. Speed should be 1-2 m/s (3.6-7.2 km/h)
3. Verify `activity_log` has `event_type: "walking"` entries
4. Check dashboard shows 🚶 Walking

### Test 3: Running Activity
1. Run/jog for 30 seconds
2. Speed should be >3 m/s (>10.8 km/h)
3. Verify `activity_log` has `event_type: "running"` entries
4. Check dashboard shows 🏃 Running

### Test 4: GPS Loss
1. Disable GPS or go indoors (no signal)
2. Verify `activity_log` has `event_type: "error"` entries
3. Check error payload contains reason

---

## Next Action

**Proceed to implement activity classification in locationController.ts:**

1. Extract speed from location data
2. Classify based on thresholds
3. Create activity event
4. Test with real movement
5. Adjust thresholds if needed

