# Admin API Testing Guide

## Overview
This guide walks you through testing all 15 admin API endpoints before building the frontend UI.

---

## Quick Setup (5 minutes)

### Step 1: Run Setup SQL
Execute the SQL commands to create a super admin and activate device 050:

```bash
# Option A: Using MySQL CLI
mysql -h 153.92.15.31 -u u875409848_sancija -p u875409848_sancija < setup-admin-test.sql

# Option B: Using Render SQL Editor (recommended)
# Copy contents of setup-admin-test.sql and run in database
```

**SQL Commands:**
```sql
UPDATE user SET user_type='super_admin', is_system_admin=1 WHERE user_id=1;
UPDATE device SET is_active=1, activated_by=1, activated_at=NOW() WHERE device_id=118;
```

### Step 2: Start Backend Server
```bash
cd gabaylakad-app/backend
npm run dev
# Server should be running on http://localhost:5000
```

### Step 3: Run Tests

**Option A: Using cURL (recommended for quick testing)**
```bash
chmod +x test-admin-api.sh
./test-admin-api.sh
```

**Option B: Using Node.js test script**
```bash
npm install node-fetch
ts-node test-admin-api.ts
```

**Option C: Manual Postman testing**
- Import the collection (see below)
- Set Bearer token in Authorization
- Test each endpoint

---

## Test Endpoints (15 total)

### 🔐 Authentication First
```
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "email": "parent@example.com",
  "password": "password123"
}
```

**Response includes:**
- `token` - JWT token (use as Bearer token in Authorization header)
- `userType` - Should be "super_admin"
- `isSystemAdmin` - Should be 1

---

## Device Management Endpoints (5)

### 1. List All Devices
```
GET http://localhost:5000/api/admin/devices
Authorization: Bearer {token}
```

**Expected Response:**
```json
{
  "message": "Devices retrieved successfully",
  "count": 1,
  "devices": [
    {
      "device_id": 118,
      "serial_number": "050",
      "is_active": true,
      "created_at": "2025-01-01T...",
      "activated_by": 1,
      "activated_by_email": "parent@example.com"
    }
  ]
}
```

### 2. Get Device Statistics
```
GET http://localhost:5000/api/admin/devices/stats/count
Authorization: Bearer {token}
```

**Expected Response:**
```json
{
  "message": "Device statistics retrieved successfully",
  "stats": {
    "active_count": 1,
    "inactive_count": 0,
    "total_count": 1,
    "in_use_count": 1
  }
}
```

### 3. Get Device Status
```
GET http://localhost:5000/api/admin/devices/118
Authorization: Bearer {token}
```

**Expected Response:**
```json
{
  "message": "Device status retrieved successfully",
  "device": {
    "device_id": 118,
    "serial_number": "050",
    "is_active": true,
    "lastActivity": { "timestamp": "...", "event_type": "..." },
    "batteryStatus": { "battery_level": 85, "timestamp": "..." }
  }
}
```

### 4. Activate Device
```
POST http://localhost:5000/api/admin/devices/118/activate
Authorization: Bearer {token}
Content-Type: application/json
```

**Expected Response (if already active):**
```json
{
  "status": 400,
  "message": "Device is already activated"
}
```

### 5. Deactivate Device
```
POST http://localhost:5000/api/admin/devices/118/deactivate
Authorization: Bearer {token}
Content-Type: application/json

{
  "reason": "Device maintenance"
}
```

**Expected Response:**
```json
{
  "message": "Device deactivated successfully",
  "device": {
    "device_id": 118,
    "serial_number": "050",
    "is_active": false
  }
}
```

---

## User Management Endpoints (6)

### 6. List All Users
```
GET http://localhost:5000/api/admin/users
Authorization: Bearer {token}
```

**Expected Response:**
```json
{
  "message": "Users retrieved successfully",
  "count": 5,
  "users": [
    {
      "user_id": 1,
      "email": "parent@example.com",
      "name": "Parent User",
      "user_type": "super_admin",
      "is_verified": 1,
      "is_system_admin": 1
    }
  ]
}
```

### 7. Get User Statistics
```
GET http://localhost:5000/api/admin/users/stats/summary
Authorization: Bearer {token}
```

**Expected Response:**
```json
{
  "message": "User statistics retrieved successfully",
  "stats": {
    "total_users": 5,
    "verified_count": 3,
    "unverified_count": 2,
    "admin_count": 1,
    "users_with_devices": 3
  }
}
```

### 8. Get User Details
```
GET http://localhost:5000/api/admin/users/1
Authorization: Bearer {token}
```

**Expected Response:**
```json
{
  "message": "User details retrieved successfully",
  "user": {
    "user_id": 1,
    "email": "parent@example.com",
    "name": "Parent User",
    "user_type": "super_admin",
    "is_verified": 1,
    "recentActivity": [...]
  }
}
```

### 9. Verify User
```
POST http://localhost:5000/api/admin/users/2/verify
Authorization: Bearer {token}
Content-Type: application/json
```

**Expected Response:**
```json
{
  "message": "User verified successfully",
  "user": {
    "user_id": 2,
    "email": "blind@example.com",
    "is_verified": true
  }
}
```

### 10. Promote User to Admin
```
POST http://localhost:5000/api/admin/users/2/promote-admin
Authorization: Bearer {token}
Content-Type: application/json
```

**Expected Response:**
```json
{
  "message": "User promoted to super admin successfully",
  "user": {
    "user_id": 2,
    "user_type": "super_admin",
    "is_system_admin": 1
  }
}
```

### 11. Demote User from Admin
```
POST http://localhost:5000/api/admin/users/2/demote-admin
Authorization: Bearer {token}
Content-Type: application/json
```

**Expected Response:**
```json
{
  "message": "User demoted successfully",
  "user": {
    "user_id": 2,
    "user_type": "caregiver",
    "is_system_admin": 0
  }
}
```

---

## System Management Endpoints (4)

### 12. System Overview
```
GET http://localhost:5000/api/admin/system/overview
Authorization: Bearer {token}
```

**Expected Response (NO LOCATION DATA):**
```json
{
  "message": "System overview retrieved successfully",
  "overview": {
    "devices": {
      "total_devices": 1,
      "active_devices": 1,
      "devices_in_use": 1
    },
    "users": {
      "total_users": 5,
      "verified_users": 3,
      "admin_users": 1
    },
    "recentActivity": {
      "activity_count": 42
    },
    "batteryStatus": [
      {
        "device_id": 118,
        "avg_battery": 85.5,
        "last_update": "2025-01-14T10:30:00"
      }
    ],
    "systemHealth": {
      "database": "healthy",
      "timestamp": "2025-01-14T10:30:00"
    }
  }
}
```

### 13. Audit Log
```
GET http://localhost:5000/api/admin/system/audit-log?limit=10&offset=0
Authorization: Bearer {token}
```

**Query Parameters:**
- `limit` - Results per page (default: 100)
- `offset` - Pagination offset (default: 0)
- `action` - Filter by action (e.g., "DEVICE_ACTIVATED")

**Expected Response:**
```json
{
  "message": "Audit log retrieved successfully",
  "pagination": {
    "limit": 10,
    "offset": 0,
    "total": 42,
    "pages": 5
  },
  "auditLogs": [
    {
      "audit_id": 1,
      "admin_user_id": 1,
      "admin_email": "parent@example.com",
      "action": "DEVICE_ACTIVATED",
      "target_type": "device",
      "target_id": 118,
      "timestamp": "2025-01-14T10:30:00"
    }
  ]
}
```

### 14. Device Diagnostics
```
GET http://localhost:5000/api/admin/system/device-diagnostics
Authorization: Bearer {token}

# For specific device:
GET http://localhost:5000/api/admin/system/device-diagnostics?deviceId=118
Authorization: Bearer {token}
```

**Expected Response (NO LOCATION DATA):**
```json
{
  "message": "Device diagnostics retrieved successfully",
  "deviceCount": 1,
  "diagnostics": [
    {
      "device_id": 118,
      "serial_number": "050",
      "is_active": true,
      "activity_count": 42,
      "last_activity": "2025-01-14T10:30:00",
      "latest_battery_level": 85
    }
  ]
}
```

### 15. System Health
```
GET http://localhost:5000/api/admin/system/health
Authorization: Bearer {token}
```

**Expected Response:**
```json
{
  "message": "System health check completed",
  "healthy": true,
  "checks": {
    "database": true,
    "dataIntegrity": true,
    "recentActivity": true
  },
  "timestamp": "2025-01-14T10:30:00"
}
```

---

## Error Handling Tests

### Test: Access without token (should fail)
```
GET http://localhost:5000/api/admin/devices
```

**Expected Response:**
```json
{
  "status": 401,
  "message": "Unauthorized: No token provided"
}
```

### Test: Non-admin user trying to access admin endpoint (should fail)
```
# Login as regular user (not super_admin)
# Then try: GET /api/admin/devices
```

**Expected Response:**
```json
{
  "status": 403,
  "message": "Forbidden: Admin access required"
}
```

### Test: Try to register with inactive device (should fail)
```
POST http://localhost:5000/api/auth/register
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "phone_number": "1234567890",
  "serial_number": "GL049",  // Assuming 049 is not activated
  ...
}
```

**Expected Response:**
```json
{
  "status": 403,
  "message": "This device has not been activated yet. Please contact the administrator to activate your device."
}
```

---

## Test Scenarios

### Scenario 1: Device Activation Workflow ✓
1. Login as super admin
2. Get device stats (verify 1 inactive device)
3. Activate device
4. Get device stats (verify now active)
5. Try to register with that device (should succeed)

### Scenario 2: User Management Workflow ✓
1. Login as super admin
2. List unverified users
3. Verify a user
4. Promote user to admin
5. Check audit log shows both actions

### Scenario 3: System Monitoring Workflow ✓
1. Get system overview (check device stats, user stats)
2. Get device diagnostics (verify battery levels)
3. Get audit log (check recent activities)
4. Get system health (verify all checks pass)

---

## Postman Collection Template

```json
{
  "info": {
    "name": "Admin API Tests",
    "version": "1.0.0"
  },
  "variable": [
    {
      "key": "base_url",
      "value": "http://localhost:5000/api",
      "type": "string"
    },
    {
      "key": "token",
      "value": "",
      "type": "string"
    }
  ]
}
```

---

## Success Criteria

✅ All 15 endpoints return 200 or expected error status
✅ Device activation prevents unverified registration
✅ Only super_admin can access admin endpoints
✅ Audit log records all admin actions
✅ No location data exposed in system overview
✅ System health check passes

---

## Troubleshooting

### "Cannot find module" errors
```bash
cd gabaylakad-app/backend
npm install
```

### 401 Unauthorized
- Check token is included in Authorization header
- Format: `Authorization: Bearer {token}`

### 403 Forbidden
- User must be super_admin
- Verify user_type and is_system_admin in database

### Database connection errors
- Verify DB_HOST, DB_PORT, DB_USER, DB_PASSWORD in .env
- Check database is running at 153.92.15.31:3306

### Device not found
- Make sure you're using device_id (118), not serial number (050)

---

## Next Steps After Testing

Once all 15 endpoints are tested and working:
1. ✅ Backend API is ready
2. ➡️ Build frontend admin UI (AdminLayout, AdminDashboard, etc.)
3. ➡️ Integrate with React components
4. ➡️ Test complete workflow end-to-end

---

**Good luck! Let me know if any tests fail.** 🚀
