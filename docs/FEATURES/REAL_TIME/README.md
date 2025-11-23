# 🔴 Real-Time Updates

Socket.io-based real-time data streaming implementation.

## Contents

### Phase 1: Backend Events
**File**: `PHASE_1_BACKEND_EVENTS_COMPLETE.md`
- Socket.io event emission implementation
- Events: `emergency_alert`, `sensor_log`, `location_update`, `activity_event`
- Controllers modified (alertController, locationController, sensorController)
- Emission payloads and timing

### Phase 2: Frontend Hooks
**File**: `PHASE_2_FRONTEND_HOOK_COMPLETE.md`
- Custom React hook: `useHistorySocket()`
- Event listeners on frontend
- Connection management with auto-reconnection
- Real-time state management

### Real-Time Analysis
**File**: `REAL_TIME_HISTORY_ANALYSIS.md`
- Complete setup status overview
- Current infrastructure
- Architecture decisions
- Implementation details

## Architecture Overview

```
Arduino Device
    │
    └─→ Backend API (Express.js)
         │
         ├─→ Database (MySQL)
         └─→ Socket.io Server
              │
              └─→ Frontend (React)
                   │
                   └─→ useHistorySocket Hook
                        │
                        ├─→ sensor_log events
                        ├─→ emergency_alert events
                        ├─→ location_update events
                        └─→ activity_event events
```

## Events Emitted

| Event | Triggered By | Payload | Consumers |
|-------|--------------|---------|-----------|
| `emergency_alert` | Alert creation | id, device_id, type, status, timestamp | History page, Dashboard |
| `sensor_log` | Sensor activity | id, device_id, event_type, payload, timestamp | History page |
| `location_update` | GPS tracking | id, device_id, latitude, longitude, timestamp | Map page, History page |
| `activity_event` | Activity detection | id, device_id, event_type, timestamp | History page |

## Implementation Checklist

### Backend Setup
- [x] Socket.io configured in app.ts
- [x] CORS enabled for frontend
- [x] io object attached to express app
- [x] Connection handlers implemented
- [x] Event emissions in controllers

### Frontend Setup
- [x] socket.io-client installed
- [x] useHistorySocket hook created
- [x] Listeners for all 4 event types
- [x] Connection status tracking
- [x] Auto-reconnection logic
- [x] Error handling

### Data Flow
- [x] Backend emits events
- [x] Frontend receives and processes
- [x] State updates trigger re-renders
- [x] Real-time UI updates

## Quick Start

### For Backend Developers
1. Read: `PHASE_1_BACKEND_EVENTS_COMPLETE.md`
2. Understand: Event emission points
3. Check: alertController.ts, locationController.ts, sensorController.ts

### For Frontend Developers
1. Read: `PHASE_2_FRONTEND_HOOK_COMPLETE.md`
2. Import: `useHistorySocket` hook
3. Use: Hook returns event data and connection status

### For Full-Stack Understanding
1. Read: `REAL_TIME_HISTORY_ANALYSIS.md`
2. Review: Both phases
3. Test: Full event flow from device to UI

## Usage Example

```typescript
// Frontend usage
import { useHistorySocket } from '../hooks/useHistorySocket';

function HistoryPage() {
  const { 
    sensorLogs,
    emergencyAlerts,
    locations,
    activities,
    connected,
    error
  } = useHistorySocket();

  // Use real-time data in component
  return <div>{/* render real-time updates */}</div>;
}
```

## Troubleshooting

### Connection Issues
- Check Socket.io server status: [REAL_TIME_HISTORY_ANALYSIS.md](./REAL_TIME_HISTORY_ANALYSIS.md)
- Verify CORS settings
- Check browser console for errors

### Events Not Received
- Verify events are emitted: [PHASE_1_BACKEND_EVENTS_COMPLETE.md](./PHASE_1_BACKEND_EVENTS_COMPLETE.md)
- Check event names match exactly
- Verify listener is active

### Data Not Updating
- Check hook implementation: [PHASE_2_FRONTEND_HOOK_COMPLETE.md](./PHASE_2_FRONTEND_HOOK_COMPLETE.md)
- Verify useState updates
- Check component re-render logic

## Related Documentation

- [Features Overview](../) - All features
- [History Page](../HISTORY_PAGE/) - History page consumer
- [Device Reference](../../DEVICE_REFERENCE/) - Device events
- [Setup Guides](../../SETUP_GUIDES/) - Initial setup

---

**Last Updated**: November 24, 2025  
**Status**: ✅ Complete
