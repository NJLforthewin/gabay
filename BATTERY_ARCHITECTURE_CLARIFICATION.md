# ⚠️ CRITICAL: Battery Controller Architecture Clarification

**Status**: 🔴 REQUIRES DECISION BEFORE PROCEEDING  
**Date**: December 2, 2025

---

## The Problem

Your project has **TWO different "battery" concepts** that could cause confusion:

### 1. Generic "battery" Table (User-Centric)
```typescript
// Current batteryController.ts
POST /api/batteries
Body: { user_id (from token), ...battery_data }
Table: INSERT INTO battery SET ?
Purpose: Store battery records associated with a user
Auth: YES - requires authenticateToken middleware
Usage: Unclear from code analysis
```

### 2. "battery_status" Table (Device-Centric)
```typescript
// What we WANT for Arduino logging
POST /api/battery-status (or /api/batteries/status)
Body: { device_id, battery_level }
Table: INSERT INTO battery_status (device_id, battery_level, ...)
Purpose: Log device battery percentage over time
Auth: NO - Arduino sends raw data
Usage: Track battery drain, alert on low battery
```

---

## Why This Matters

The Arduino device sends battery data like this:
```json
{
  "device_id": 63,
  "battery_level": 85
}
```

But the CURRENT code expects:
```typescript
export const createBattery = async (req: AuthRequest, res: Response) => {
    const userId = req.user?.userId;  // ← Arduino doesn't have this!
    if (!userId) return res.status(401).json({ ... }); // ← Will REJECT Arduino!
    const battery = { ...req.body, user_id: userId };
    await pool.query('INSERT INTO battery SET ?', [battery]);
};
```

**This means the Arduino CANNOT call the current endpoint.**

---

## What We Need to Do

### Option A: CREATE A NEW ENDPOINT (Recommended)

**Create new function in `batteryController.ts`**:

```typescript
/**
 * Log device battery status (called by Arduino device)
 * Called when device reports battery level
 * No authentication required (device sends data directly)
 */
export const logBatteryStatus = async (req: Request, res: Response) => {
    try {
        const { device_id, battery_level } = req.body;

        // Validate
        if (!device_id || battery_level === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: device_id, battery_level'
            });
        }

        // Verify device exists
        const [deviceRows] = await pool.query(
            'SELECT serial_number FROM device WHERE device_id = ?',
            [device_id]
        );

        if ((deviceRows as any[]).length === 0) {
            return res.status(404).json({ success: false, message: 'Device not found' });
        }

        const serial_number = (deviceRows as any[])[0].serial_number;

        // SMART FILTER: Check if we should save
        const { shouldSave, reason, lastLevel } = await shouldSaveBattery(
            device_id,
            parseFloat(String(battery_level)),
            pool
        );

        console.log('[Battery Smart Filter]', {
            device_id,
            currentLevel: battery_level,
            lastLevel,
            shouldSave,
            reason
        });

        // ALWAYS emit (real-time dashboard needs current %)
        const io = req.app.get('io');
        if (io) {
            io.emit('battery_update', {
                device_id,
                serial_number,
                battery_level: parseFloat(String(battery_level)),
                timestamp: new Date().toISOString(),
                _is_saved: shouldSave
            });
        }

        // CONDITIONALLY save
        let battery_id = null;
        if (shouldSave) {
            const [result] = await pool.query(
                `INSERT INTO battery_status (device_id, battery_level, timestamp) 
                 VALUES (?, ?, NOW())`,
                [device_id, battery_level]
            );
            battery_id = (result as ResultSetHeader).insertId;
            console.log(`✅ Battery saved: device ${device_id} = ${battery_level}%`);

            // Update device_status for dashboard
            await pool.query(
                `UPDATE device_status 
                 SET battery_level_last = ?, updated_at = NOW()
                 WHERE device_id = ?`,
                [battery_level, device_id]
            ).catch(() => {});

            // Check if battery is low and create alert
            if (parseFloat(String(battery_level)) < 20) {
                try {
                    const [userRows] = await pool.query(
                        'SELECT user_id FROM user WHERE device_id = ?',
                        [device_id]
                    );

                    if ((userRows as any[]).length > 0) {
                        const user_id = (userRows as any[])[0].user_id;
                        await pool.query(
                            `INSERT INTO alert (device_id, user_id, serial_number, alert_type, alert_description, trigger_type, timestamp)
                             VALUES (?, ?, ?, ?, ?, ?, NOW())`,
                            [device_id, user_id, serial_number, 'Low Battery', `Battery level at ${battery_level}%`, 'battery_low']
                        );
                    }
                } catch (alertError) {
                    console.error('[Battery Alert Error]', alertError);
                }
            }
        } else {
            console.log(`⏩ Battery skipped: ${reason}`);
        }

        res.status(201).json({
            success: true,
            message: shouldSave ? 'Battery logged' : 'Battery received (not logged)',
            device_id,
            serial_number,
            battery_level: parseFloat(String(battery_level)),
            battery_id,
            _debug: { shouldSave, reason }
        });
    } catch (error) {
        console.error('[logBatteryStatus ERROR]', error);
        res.status(500).json({
            success: false,
            message: 'Failed to log battery status',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
```

---

### New Route in `batteryRoutes.ts`

```typescript
import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import {
  getAllBatteries,
  getBatteryById,
  createBattery,
  updateBattery,
  deleteBattery,
  logBatteryStatus  // ← ADD THIS NEW FUNCTION
} from '../controllers/batteryController';

const router = Router();

// OLD ROUTES (keep these for user battery management)
router.get('/', authenticateToken, getAllBatteries);
router.get('/:id', authenticateToken, getBatteryById);
router.post('/', authenticateToken, createBattery);      // User battery record
router.put('/:id', authenticateToken, updateBattery);
router.delete('/:id', authenticateToken, deleteBattery);

// NEW ROUTE (for Arduino device battery logging)
router.post('/status/log', logBatteryStatus);  // ← Arduino calls this, NO auth

export default router;
```

**API Endpoints After Change**:
```
POST /api/batteries          ← User battery (requires auth)
POST /api/batteries/status/log  ← Arduino battery logging (no auth)
```

---

### Option B: MODIFY EXISTING ENDPOINT (Alternative)

If you want to reuse `POST /api/batteries` for Arduino:

```typescript
// Check if request has authentication token
const hasAuth = req.headers.authorization !== undefined;

if (hasAuth) {
    // User endpoint: requires userId
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ ... });
    // Insert into generic battery table
    await pool.query('INSERT INTO battery SET ?', [{ ...req.body, user_id: userId }]);
} else {
    // Device endpoint: requires device_id
    const { device_id, battery_level } = req.body;
    if (!device_id) return res.status(400).json({ ... });
    // Insert into battery_status table with smart filter
    const { shouldSave } = await shouldSaveBattery(device_id, battery_level, pool);
    if (shouldSave) {
        await pool.query('INSERT INTO battery_status (device_id, battery_level, ...) VALUES (?, ?, ...)', [...]);
    }
}
```

**Problem**: Confusing - one endpoint serves two purposes.

---

## Recommendation

### ✅ Use Option A (New Endpoint)

**Why?**:
1. **Clear separation of concerns** - user battery ≠ device battery status
2. **No authentication on device endpoint** - Arduino doesn't need token
3. **Easier to test** - can call `/batteries/status/log` without login
4. **Easier to maintain** - two functions, two tables, clear purpose
5. **Follows pattern** - matches water and activity controllers (no auth on device endpoints)

---

## Decision Matrix

| Aspect | Option A (New Endpoint) | Option B (One Endpoint) |
|--------|------------------------|------------------------|
| **Clarity** | ✅ Clear | ❌ Confusing |
| **Maintainability** | ✅ Easy | ❌ Complex |
| **Testing** | ✅ Simple | ❌ Requires token/no token testing |
| **API Consistency** | ✅ Matches water/activity | ❌ Different pattern |
| **Code Changes** | 2 files (controller + routes) | 1 file (controller) |
| **Backward Compatibility** | ✅ Yes (new endpoint) | ❌ Maybe issues |

---

## What Do We Do Next?

**Before we implement, you need to tell us**:

1. **Is the current `battery` table still being used?**
   - If YES → Keep Option A (separate endpoints)
   - If NO → Can simplify even further

2. **Should Arduino call a separate endpoint?**
   - If YES → Use Option A (recommended)
   - If NO → Use Option B (consolidate)

3. **Do you need alerts for low battery?**
   - If YES → We'll add that to the new endpoint
   - If NO → We'll skip the alert logic

---

## Impact Analysis

### If We Do Option A:
- ✅ Arduino calls: `POST /api/batteries/status/log` with smart filtering
- ✅ Users still use: `POST /api/batteries` (unchanged)
- ✅ Water still calls: `POST /api/water` (unchanged)
- ✅ Activity still calls: `POST /api/activity` (unchanged)
- **Total changes**: 2 new lines in controller, 2 new imports, 1 new route

### If We Do Option B:
- ✅ Arduino and users use: `POST /api/batteries` (conditional auth)
- ❌ More complex logic in one function
- ❌ Harder to debug
- **Total changes**: Same controller function modified, more conditional logic

---

## Files That Would Change

### Option A: Recommended

```
backend/src/
├── controllers/
│   └── batteryController.ts
│       └── ADD: logBatteryStatus() function
│       └── IMPORT: shouldSaveBattery from utils
│
└── routes/
    └── batteryRoutes.ts
        └── ADD: router.post('/status/log', logBatteryStatus)
        └── IMPORT: logBatteryStatus from controller
```

### Option B: Alternative

```
backend/src/
└── controllers/
    └── batteryController.ts
        └── MODIFY: createBattery() function
        └── IMPORT: shouldSaveBattery from utils
```

---

## ✅ What's Ready to Go

REGARDLESS of your choice, we're ready to:
1. ✅ Create `utils/smartFilters.ts` (ready)
2. ✅ Update `waterController.ts` (ready)
3. ✅ Update `activityController.ts` (ready)
4. ⏳ Update/Create battery controller (waiting for your decision)

---

## Summary

**The battery question doesn't block the other two controllers.**

You can tell us:
- "Go with Option A" → We create a new endpoint
- "Go with Option B" → We modify the existing one
- "I'm not sure" → We recommend Option A and can proceed

Either way, we'll have smart filtering for all three data types. The only question is HOW the Arduino sends battery data.

