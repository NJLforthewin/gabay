# Device ID & Serial Number Reference

## The Three Identifiers:

### 1. **user_id** (User Account)
- Links to: `user` table
- Purpose: Identify which account/person
- Example: `user_id = 5`
- Where: JWT token contains this (`req.user?.userId`)

### 2. **device_id** (Device Database FK)
- Links to: `device` table (primary key)
- Purpose: Database identifier for physical IoT device
- Example: `device_id = 63`
- Relationship: `user.device_id → device.device_id`
- **IMPORTANT**: Do NOT show this to users - it's an internal ID

### 3. **serial_number** (Device Serial)
- Links to: `device` table (business key)
- Purpose: Human-readable device identifier
- Example: `serial_number = "GL001"`
- Relationship: `device.serial_number`
- **IMPORTANT**: SHOW THIS to users - it's what they registered with

## Data Fetch Pattern:

All dashboard endpoints should follow this pattern:

```typescript
// Step 1: Get user's device_id from token
const userId = req.user?.userId;  // From JWT

// Step 2: Query user table for device_id
const [userRows] = await pool.query(
    'SELECT device_id FROM user WHERE user_id = ?',
    [userId]
);
const deviceId = userRows[0].device_id;  // e.g., 63

// Step 3: Use device_id to filter ALL data queries
const [data] = await pool.query(
    'SELECT * FROM some_table WHERE device_id = ?',
    [deviceId]
);

// Step 4: Also JOIN to get serial_number for frontend
// SELECT ..., d.serial_number FROM some_table s
// JOIN device d ON s.device_id = d.device_id
// WHERE s.device_id = ?
```

## Frontend Usage:

### What to Display:
```typescript
// Show this ✅
display `Serial: ${user.serial_number}`  // "Serial: GL001"

// NOT this ❌
display `Device ID: ${user.device_id}`   // "Device ID: 63"
```

### Props Pattern:
```typescript
// Cards should receive serial_number for consistency
<DashboardLocationCard serialNumber={serialNumber} />
<DashboardBatteryCard serialNumber={serialNumber} />
<DashboardActivityCard serialNumber={serialNumber} />

// Backend will use it to:
// 1. Look up device_id from serial_number if needed
// 2. Filter queries to that device_id
// 3. Return data for display
```

## Where Each Component Uses Device ID:

| Component | Method | Status |
|-----------|--------|--------|
| `Dashboard.tsx` | Gets `serialNumber` from `data.user.serial_number` | ✅ Correct |
| `DashboardLocationCard` | Receives `serialNumber` prop, uses for socket | ✅ Correct |
| `DashboardBatteryCard` | Endpoint now filters by user's device_id | ✅ Fixed |
| `DashboardHeaderCard` | Gets serial from user context | ✅ Correct |
| `History.tsx` | Gets device_id from profile, uses for stats API | ✅ Correct |
| `Location Pages` | Uses serial_number or device_id from props | ✅ Correct |

## Key Rules to Follow:

1. **Always Start with userId** - Use JWT token
2. **Always Filter Queries** - WHERE device_id = ?
3. **Always Get serial_number** - For frontend display
4. **Never Show device_id** - Internal only
5. **Use Serial for UI** - User-facing labels

## Example: Adding a New Dashboard Card

```typescript
// Backend Endpoint
export const getNewCardData = async (req: Request, res: Response) => {
    try {
        // 1. Get user's device_id
        const userId = req.user?.userId;
        const [userRows] = await pool.query(
            'SELECT device_id FROM user WHERE user_id = ?',
            [userId]
        );
        const deviceId = userRows[0].device_id;
        
        // 2. Query with device_id filter
        const [rows] = await pool.query(`
            SELECT *, d.serial_number 
            FROM new_table n
            JOIN device d ON n.device_id = d.device_id
            WHERE n.device_id = ?
        `, [deviceId]);
        
        res.json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// Frontend Component
<DashboardNewCard serialNumber={serialNumber} />

// Card Component
const DashboardNewCard: React.FC<{ serialNumber: string }> = ({ serialNumber }) => {
    const fetchData = async () => {
        const res = await fetchWithAuth('/api/dashboard/new-card');
        return await res.json();
    };
    // ... use serialNumber for any socket connections or API calls
};
```

## Testing: How to Verify Correct Implementation

1. **Check Database:**
   ```sql
   SELECT u.user_id, u.device_id, d.serial_number, d.device_id
   FROM user u
   JOIN device d ON u.device_id = d.device_id
   WHERE u.user_id = 5;
   ```
   Expected: `user_id=5, device_id=63, serial_number="GL001"`

2. **Check API Response:**
   ```bash
   curl -H "Authorization: Bearer <token>" http://localhost:5000/api/dashboard
   
   Response: { user: { serial_number: "GL001", device_id: 63 }, data: [...] }
   ```
   Should see data for device_id=63 ONLY

3. **Check Frontend Display:**
   - Serial number shows as "GL001" ✅
   - No numeric IDs visible to user ✅
   - All cards show same device data ✅
