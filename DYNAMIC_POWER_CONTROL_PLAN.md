# Dynamic Online/Offline Status & Device Power Switch Implementation Plan

## Current State (What Exists)

### Database
- **device table** has `is_active` bit field (1=active, 0=inactive)
- **device_status table** tracks sensor statuses but NO power/online field

### Backend
- `/api/dashboard/device/:deviceId` endpoint returns device info
- Device status tracked in device_status table
- No endpoint to toggle power ON/OFF

### Frontend
- **DashboardHeaderCard.tsx** shows online/offline status using `isOnline` prop (from `user?.device_active`)
- **LocationInfoPanel.tsx** shows "Device Online/Offline" badge
- **DeviceInfoModal.tsx** shows online/offline chip
- Status comes from `user.device_active` field (static, from user table)
- **NO SWITCH/BUTTON to toggle power**

---

## Problem

Current implementation:
- Online/offline status is **STATIC** (from user table `device_active`)
- User needs to **press physical switch on device** to toggle power
- Dashboard shows **outdated status** (doesn't reflect real device state)
- **No way to remotely control device power** from dashboard

---

## Solution Architecture

### 3 Layers to Implement

#### 1. **DATABASE CHANGES**
Add dynamic tracking of device power state

#### 2. **BACKEND CHANGES**
Create endpoints to:
- Get current device power status (with last heartbeat timestamp)
- Toggle device power ON/OFF
- Detect device offline (no location update > 30 seconds)

#### 3. **FRONTEND CHANGES**
Add interactive power switch to:
- DashboardHeaderCard (primary location)
- MobileHeaderCard (mobile)
- DeviceInfoModal (details modal)

---

## EXACT IMPLEMENTATION PLAN

### STEP 1: DATABASE

**Add column to device_status table:**
```sql
ALTER TABLE device_status ADD COLUMN (
  power_status ENUM('ON', 'OFF') DEFAULT 'ON',
  last_heartbeat DATETIME,
  is_online TINYINT(1) DEFAULT 0
);
```

**Or create dedicated table (better):**
```sql
CREATE TABLE IF NOT EXISTS device_power_control (
  device_id INT NOT NULL PRIMARY KEY,
  power_status ENUM('ON', 'OFF') DEFAULT 'ON',
  last_heartbeat DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_online TINYINT(1) DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_power_device FOREIGN KEY (device_id) REFERENCES device(device_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

**Benefits of separate table:**
- Clean separation of concerns
- Easier to query online status
- Can add more power-related fields later

---

### STEP 2: BACKEND IMPLEMENTATION

#### A. Create Power Control Endpoints

**File: `src/routes/deviceRoutes.ts` (new)**
```typescript
router.get('/power-status/:deviceId', authenticateToken, getPowerStatus);
router.post('/power-toggle/:deviceId', authenticateToken, togglePowerStatus);
router.get('/online-status/:deviceId', authenticateToken, getOnlineStatus);
```

#### B. Create Controller Functions

**File: `src/controllers/powerController.ts` (new)**

**1. Get Current Power Status:**
```typescript
export const getPowerStatus = async (req: AuthRequest, res: Response) => {
  const deviceId = req.params.deviceId;
  
  const [rows] = await dbQuery(
    'SELECT power_status, last_heartbeat, is_online FROM device_power_control WHERE device_id = ?',
    [deviceId]
  );
  
  if (!rows || rows.length === 0) {
    return res.status(404).json({ success: false, message: 'Device not found' });
  }
  
  res.json({
    success: true,
    power_status: rows[0].power_status,
    is_online: rows[0].is_online,
    last_heartbeat: rows[0].last_heartbeat
  });
};
```

**2. Toggle Power ON/OFF:**
```typescript
export const togglePowerStatus = async (req: AuthRequest, res: Response) => {
  const deviceId = req.params.deviceId;
  const { action } = req.body; // 'ON' or 'OFF'
  
  if (!['ON', 'OFF'].includes(action)) {
    return res.status(400).json({ success: false, message: 'Invalid action' });
  }
  
  const [result] = await dbQuery(
    'UPDATE device_power_control SET power_status = ? WHERE device_id = ?',
    [action, deviceId]
  );
  
  res.json({
    success: true,
    power_status: action,
    message: `Device power set to ${action}`
  });
};
```

**3. Check if Device Online (Heartbeat):**
```typescript
export const getOnlineStatus = async (req: AuthRequest, res: Response) => {
  const deviceId = req.params.deviceId;
  
  // Get last location/activity update
  const [locRows] = await dbQuery(
    'SELECT timestamp FROM location_log WHERE device_id = ? ORDER BY timestamp DESC LIMIT 1',
    [deviceId]
  );
  
  if (!locRows || locRows.length === 0) {
    return res.json({ success: true, is_online: false, reason: 'No data received' });
  }
  
  const lastUpdate = new Date(locRows[0].timestamp);
  const now = new Date();
  const secondsSince = (now.getTime() - lastUpdate.getTime()) / 1000;
  const OFFLINE_THRESHOLD = 30; // 30 seconds
  
  const is_online = secondsSince < OFFLINE_THRESHOLD;
  
  // Update device_power_control table
  await dbQuery(
    'UPDATE device_power_control SET is_online = ?, last_heartbeat = ? WHERE device_id = ?',
    [is_online ? 1 : 0, lastUpdate, deviceId]
  );
  
  res.json({
    success: true,
    is_online,
    last_update: lastUpdate,
    seconds_since: secondsSince.toFixed(1)
  });
};
```

#### C. Update Location Endpoint

**In `locationController.ts`, after saving location:**
```typescript
// Update device power control with heartbeat
try {
  await dbQuery(
    'UPDATE device_power_control SET last_heartbeat = ?, is_online = 1 WHERE device_id = ?',
    [new Date(), device_id]
  );
} catch (err) {
  console.warn('Failed to update heartbeat');
}
```

#### D. Update Dashboard Data Endpoint

**In `dashboardController.ts` getDashboardData():**
```typescript
// Get power status
const [powerRows] = await dbQuery(
  'SELECT power_status, is_online, last_heartbeat FROM device_power_control WHERE device_id = ?',
  [deviceId]
);

const powerStatus = powerRows?.[0] || { power_status: 'ON', is_online: false };

return res.json({
  ...existingData,
  device_power_status: powerStatus.power_status,
  device_is_online: powerStatus.is_online,
  device_last_heartbeat: powerStatus.last_heartbeat
});
```

---

### STEP 3: FRONTEND IMPLEMENTATION

#### A. Create Power Switch Component

**File: `src/components/PowerSwitchToggle.tsx` (new)**
```typescript
interface PowerSwitchProps {
  deviceId: number;
  initialStatus: 'ON' | 'OFF';
  isOnline: boolean;
  onToggle?: (newStatus: 'ON' | 'OFF') => void;
}

export const PowerSwitchToggle: React.FC<PowerSwitchProps> = ({
  deviceId,
  initialStatus,
  isOnline,
  onToggle
}) => {
  const [status, setStatus] = useState<'ON' | 'OFF'>(initialStatus);
  const [loading, setLoading] = useState(false);
  
  const handleToggle = async () => {
    setLoading(true);
    const newStatus = status === 'ON' ? 'OFF' : 'ON';
    
    try {
      const res = await fetchWithAuth(
        `/api/device/power-toggle/${deviceId}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: newStatus })
        }
      );
      
      const data = await res.json();
      if (data.success) {
        setStatus(newStatus);
        onToggle?.(newStatus);
      }
    } catch (err) {
      console.error('Toggle failed:', err);
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Switch
        checked={status === 'ON'}
        onChange={handleToggle}
        disabled={!isOnline || loading}
        color="primary"
      />
      <Typography variant="caption" fontWeight={600}>
        {status}
      </Typography>
      {!isOnline && (
        <Tooltip title="Device is offline">
          <WarningIcon sx={{ fontSize: 16, color: '#FF3B30' }} />
        </Tooltip>
      )}
    </Box>
  );
};
```

#### B. Update DashboardHeaderCard

**In `src/components/DashboardComp/DashboardCard/DashboardHeaderCard.tsx`:**

Add to props:
```typescript
interface DashboardHeaderCardProps {
  // ... existing props
  deviceId?: number;
  powerStatus?: 'ON' | 'OFF';
  onPowerToggle?: (status: 'ON' | 'OFF') => void;
}
```

Add to JSX (in status section):
```tsx
<PowerSwitchToggle
  deviceId={deviceId}
  initialStatus={powerStatus || 'ON'}
  isOnline={isOnline}
  onPowerToggle={onPowerToggle}
/>
```

#### C. Update MobileHeaderCard

Same as DashboardHeaderCard - add PowerSwitchToggle component

#### D. Update DeviceInfoModal

**In `src/components/LocationComp/DeviceInfoModal.tsx`:**

Add power toggle in the modal:
```tsx
<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
  <Typography variant="subtitle2">Power Status</Typography>
  <PowerSwitchToggle
    deviceId={info.device_id}
    initialStatus={info.power_status || 'ON'}
    isOnline={info.is_online}
  />
</Box>
```

#### E. Update Dashboard.tsx

Pass device power data to HeaderCard:
```typescript
<DashboardHeaderCard
  // ... existing props
  deviceId={deviceId}
  powerStatus={data?.device_power_status}
  onPowerToggle={(status) => {
    // Optionally refresh dashboard
  }}
/>
```

---

### STEP 4: Real-time Updates (Optional - Socket.io)

**Emit power status change:**
```typescript
io.emit('power_status_update', {
  device_id: deviceId,
  power_status: newStatus,
  timestamp: new Date().toISOString()
});
```

**Frontend listens:**
```typescript
useEffect(() => {
  socket?.on('power_status_update', (data) => {
    if (data.device_id === deviceId) {
      setPowerStatus(data.power_status);
    }
  });
}, [socket, deviceId]);
```

---

## Implementation Order

1. **Database**: Add device_power_control table (or alter device_status)
2. **Backend**: Create power control endpoints
3. **Backend**: Update location heartbeat tracking
4. **Frontend**: Create PowerSwitchToggle component
5. **Frontend**: Update DashboardHeaderCard with toggle
6. **Frontend**: Update MobileHeaderCard
7. **Frontend**: Update DeviceInfoModal
8. **Testing**: Toggle power, verify status updates

---

## What Device IDE Code Does

Device Arduino code already:
- ✅ Sends location every 5 seconds (heartbeat)
- ✅ Has on/off switch (GPIO pin 4)

**But it doesn't:**
- Respond to backend commands to toggle power
- Report current power state

**To make it fully dynamic, device firmware would need:**
- Listen for HTTP POST `/api/device/power-command/{device_id}`
- Execute power command (turn relay ON/OFF)
- Report power state in heartbeat

**For now:** Frontend switch updates database, next device ping shows new status.

---

## Summary

| Layer | Component | Action |
|-------|-----------|--------|
| **DB** | device_power_control | Track power state + last heartbeat + is_online |
| **Backend** | powerController.ts | GET power status, POST toggle, GET online status |
| **Backend** | locationController.ts | Update heartbeat on every location received |
| **Frontend** | PowerSwitchToggle.tsx | Interactive toggle switch component |
| **Frontend** | DashboardHeaderCard | Integrate toggle (primary) |
| **Frontend** | MobileHeaderCard | Integrate toggle (mobile) |
| **Frontend** | DeviceInfoModal | Integrate toggle (details) |

This makes online/offline status **DYNAMIC** and adds **REMOTE CONTROL** capability.

