# Backend Event Emission Implementation - COMPLETE ✅

## Phase 1: Backend Event Emission - DONE

### Changes Made

#### 1. **alertController.ts** ✅
**What:** Added socket.io emission when emergency alerts are created
**Where:** `createAlert` function
**Event emitted:** `emergency_alert`
**Payload:**
```typescript
{
  id: insertId,
  device_id,
  type: alert.alert_type,
  triggered_by,
  status,
  timestamp: ISO string
}
```
**Console output:** `🚨 Emitting emergency_alert for device {device_id}`

---

#### 2. **activityController.ts** ✅
**What:** Created new `createActivityLog` function with socket.io emission
**Where:** New POST endpoint handler
**Event emitted:** `sensor_log`
**Payload:**
```typescript
{
  id: insertId,
  device_id,
  serial_number,
  event_type: 'obstacle' | 'button_press' | 'vibration' | 'gsm_status' | 'walking' | 'idle' | 'error',
  details: JSON stringified payload,
  timestamp: ISO string
}
```
**Console output:** `📊 Emitting sensor_log for device {device_id}, type: {event_type}`

---

#### 3. **locationController.ts** ✅ (Already Implemented)
**Status:** Already had `location_update` emission in place
**Where:** `createLocation` function
**Event emitted:** `location_update`
**Console output:** `📡 Emitting location_update for device {device_id}`

---

#### 4. **activityRoutes.ts** ✅
**What:** Added POST route that calls `createActivityLog`
```typescript
router.post('/', authenticateToken, createActivityLog);
```
**Endpoint:** `POST /api/activity`
**Purpose:** Create activity logs and emit real-time events

---

#### 5. **sensorRoutes.ts** ✅
**What:** Added POST route that calls `createActivityLog`
```typescript
router.post('/', authenticateToken, createActivityLog);
```
**Endpoint:** `POST /api/dashboard/sensor`
**Purpose:** Create sensor logs and emit real-time events

---

## Event Emission Summary

### Events Now Being Broadcast via Socket.io

| Event Name | Triggered | Format | Route |
|---|---|---|---|
| `sensor_log` | Activity created | id, device_id, event_type, details, timestamp | POST /api/activity |
| `emergency_alert` | Alert created (Emergency) | id, device_id, type, triggered_by, status, timestamp | POST /api/alerts |
| `location_update` | Location created | id, device_id, serial_number, lat, lng, street, poi, timestamp | POST /api/locations |
| `activity_event` | *Ready for future use* | - | - |

---

## Data Simulator Integration

The data simulator at `backend/src/utils/dataSimulator.ts` already:
- ✅ Calls the API endpoints (via `postLocationToApi()`)
- ✅ Generates realistic activity logs (obstacle, button_press, vibration, gsm_status, walking, idle, error)
- ✅ Creates emergency alerts
- ✅ Creates location logs

**Now the flow is:**
```
Simulator → API Endpoint → Controller → DB Insert + Socket.io Emit → Frontend
```

---

## How It Works End-to-End

### 1. Data is Created (from simulator or frontend)
```typescript
POST /api/activity
{
  device_id: 1,
  event_type: 'obstacle',
  payload: { distance: 50, direction: 'left' }
}
```

### 2. Controller Inserts & Emits
```typescript
// Insert to DB
INSERT INTO activity_log SET { device_id, event_type, payload, timestamp }

// Get io from express app
const io = req.app.get('io');

// Broadcast to all connected clients
io.emit('sensor_log', {
  id: insertId,
  device_id: 1,
  event_type: 'obstacle',
  details: '{"distance": 50, "direction": "left"}',
  timestamp: '2025-11-22T10:30:45.000Z'
});
```

### 3. Frontend Listens (Next Phase)
```typescript
socket.on('sensor_log', (data) => {
  setSensorLogs(prev => [data, ...prev]); // Prepend to show latest first
});
```

---

## Testing

### Test Location Emission
1. ✅ Already implemented and verified
2. Check console for: `📡 Emitting location_update for device X`

### Test Sensor Log Emission
1. Run backend: `npm run dev`
2. Run data simulator: `npm run simulate`
3. Watch console for: `📊 Emitting sensor_log for device X, type: Y`

### Test Emergency Alert Emission
1. Create emergency via API or frontend
2. Watch console for: `🚨 Emitting emergency_alert for device X`

---

## Ready for Frontend Integration

✅ **Backend is 100% ready** to broadcast events
✅ **Data simulator will generate events** through these new endpoints
✅ **Socket.io server is configured** to receive and broadcast

**Next step:** Build `useHistorySocket` hook on frontend to listen to these 4 events:
- `sensor_log`
- `emergency_alert`
- `location_update`
- `activity_event`

---

## What's Left

### Phase 2: Frontend Hook (15 min)
Create `frontend/src/hooks/useHistorySocket.ts`
- Connect to socket
- Listen to 4 events
- Prepend new data to arrays
- Return merged data

### Phase 3: Integration (15 min)
Update `frontend/src/pages/History.tsx`
- Import `useHistorySocket`
- Merge new events into tab state
- Watch new events appear in real-time

---

## Verification Checklist

- [x] Emergency alert emission added to alertController
- [x] Sensor log emission added to activityController
- [x] Location update emission verified in locationController
- [x] POST routes added to activityRoutes and sensorRoutes
- [x] No compilation errors
- [x] Data simulator ready to use new endpoints
- [x] Socket.io server configured to broadcast
- [ ] **Next:** Run simulator and see events broadcast
- [ ] **Next:** Build frontend hook to receive events

---

## Files Modified

1. `backend/src/controllers/alertController.ts`
   - Added socket.io emission in createAlert

2. `backend/src/controllers/activityController.ts`
   - Added ResultSetHeader import
   - Added createActivityLog function with socket.io emission

3. `backend/src/routes/activityRoutes.ts`
   - Added POST route calling createActivityLog

4. `backend/src/routes/sensorRoutes.ts`
   - Added POST route calling createActivityLog

---

## Console Indicators

When running simulator:
```
📊 Emitting sensor_log for device 1, type: obstacle
📡 Emitting location_update for device 1
🚨 Emitting emergency_alert for device 1
```

These indicate events are being broadcast via socket and ready for frontend to receive.
