# Quick Test Guide

## 3-Minute Setup & Test

### Step 1: Create Admin User (1 minute)
```bash
node setup-admin.js
```

This will:
- Create admin user (admin / admin123)
- Set user as super_admin
- Activate device 118

**Output:**
```
✓ Setup Complete!
  Username: admin
  Password: admin123
```

### Step 2: Start Backend (1 minute)
```bash
cd gabaylakad-app/backend
npm run dev
```

Server should be running on `http://localhost:5000`

### Step 3: Run Tests (1 minute)

**Option A: Using Node.js (RECOMMENDED)**
```bash
node test-admin-api.js
```

**Option B: Using cURL**
```bash
chmod +x test-admin-api.sh
./test-admin-api.sh
```

**Option C: Manual Postman**
See ADMIN_API_TEST_GUIDE.md for detailed endpoint documentation

---

## Expected Output

✅ All 15 endpoints should return success:
- 5 Device endpoints
- 6 User endpoints  
- 4 System endpoints

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| `Cannot find module 'node-fetch'` | Use `test-admin-api.js` (not .ts) |
| `ERR_MODULE_NOT_FOUND` | Make sure backend is running on localhost:5000 |
| 401 Unauthorized | Run setup-admin.js first to create admin user |
| `403 Forbidden` | User is not super_admin - run setup SQL first |

---

## What Gets Tested

✅ Device management (list, stats, activate, deactivate)
✅ User management (list, verify, promote, demote)  
✅ System monitoring (overview, audit log, diagnostics, health)
✅ Security (requireAdmin middleware blocks non-admins)
✅ Device activation workflow (blocking unverified registration)

---

That's it! The backend admin system is ready to go. 🚀
