# Admin Dashboard Quick Reference

## Quick Start

### Terminal 1: Start Admin Backend
```bash
cd c:\Users\RYZEN\ 7\animal-1\Admin-gabaylakad\backend
npm start
```
Server runs on: **http://localhost:5001**

### Terminal 2: Start Admin Frontend
```bash
cd c:\Users\RYZEN\ 7\animal-1\Admin-gabaylakad\frontend
npm run dev
```
Dashboard runs on: **http://localhost:3000**

### Terminal 3: Start Main Backend (optional, needed for auth)
```bash
cd c:\Users\RYZEN\ 7\animal-1\gabaylakad-app\backend
npm start
```
API runs on: **http://localhost:5000**

---

## Login Credentials

```
Email/Username: admin
Password: admin123
```

---

## Dashboard Pages

| Page | URL | Purpose |
|------|-----|---------|
| Dashboard | http://localhost:3000/dashboard | Overview statistics |
| Devices | http://localhost:3000/devices | Manage device activation |
| Users | http://localhost:3000/users | Verify and manage admins |
| System | http://localhost:3000/system | Health and audit logs |
| Login | http://localhost:3000/login | Admin authentication |

---

## Key Features

### Device Management
✅ List all devices (ID, serial, status)
✅ Activate/deactivate devices
✅ View device statistics

### User Management
✅ List all users with details
✅ Verify unverified users
✅ Promote users to admin
✅ Demote admins

### System Monitoring
✅ View system statistics
✅ Check database health
✅ Review audit log of actions
✅ Monitor device diagnostics

---

## API Endpoints

All require: `Authorization: Bearer {token}`

**Devices:**
- GET /api/admin/devices
- GET /api/admin/devices/stats/count
- GET /api/admin/devices/:id
- POST /api/admin/devices/:id/activate
- POST /api/admin/devices/:id/deactivate

**Users:**
- GET /api/admin/users
- GET /api/admin/users/stats/summary
- GET /api/admin/users/:id
- POST /api/admin/users/:id/verify
- POST /api/admin/users/:id/promote-admin
- POST /api/admin/users/:id/demote-admin

**System:**
- GET /api/admin/system/overview
- GET /api/admin/system/audit-log
- GET /api/admin/system/device-diagnostics
- GET /api/admin/system/health

---

## File Structure

```
Admin-gabaylakad/
├── backend/
│   ├── src/
│   │   ├── app.ts
│   │   ├── middleware/authMiddleware.ts
│   │   ├── routes/adminRoutes.ts
│   │   ├── controllers/
│   │   │   ├── adminDeviceController.ts
│   │   │   ├── adminUserController.ts
│   │   │   └── adminSystemController.ts
│   │   └── utils/db.ts
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── App.tsx
    │   ├── index.tsx
    │   ├── pages/
    │   │   ├── LoginPage.tsx
    │   │   ├── DashboardPage.tsx
    │   │   ├── DeviceManagementPage.tsx
    │   │   ├── UserManagementPage.tsx
    │   │   └── SystemOverviewPage.tsx
    │   ├── components/Layout.tsx
    │   ├── context/AuthContext.tsx
    │   └── services/api.ts
    ├── public/index.html
    └── package.json
```

---

## Environment Variables

### Backend (.env)
```
PORT=5001
DB_HOST=153.92.15.31
DB_PORT=3306
DB_USER=u875409848_sancija
DB_PASSWORD=Gabaylakad123
DB_NAME=u875409848_sancija
JWT_SECRET=supersecret
```

### Frontend (.env)
```
VITE_API_BASE_URL=http://localhost:5001
VITE_API_LOGIN_URL=http://localhost:5000/api/auth/login
```

---

## Testing

### Test Admin Backend
```bash
curl http://localhost:5001/api/admin/health
```

### Test Frontend Build
```bash
cd Admin-gabaylakad/frontend
npm run build
npm run preview
```

### Test Device Activation
1. Go to Devices page
2. Find an inactive device
3. Click "Activate"
4. Check System page audit log for confirmation

### Test User Verification
1. Go to Users page
2. Find an unverified user
3. Click "Verify"
4. Check System page audit log for confirmation

---

## Database

**Connection Details:**
- Host: 153.92.15.31
- Port: 3306
- Username: u875409848_sancija
- Password: Gabaylakad123
- Database: u875409848_sancija

**Key Tables:**
- `users` - User accounts with role info
- `devices` - Device list with activation status
- `admin_audit_logs` - Log of admin actions

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Can't login | Verify main backend running on port 5000 |
| API 401 error | Check token in localStorage |
| Database error | Verify database connection |
| Port in use | Change port or kill process on port |
| CORS error | Verify API base URL in .env |

---

## Admin System Architecture

```
Client (Port 3000)
     ↓
Login on Main Backend (Port 5000) → Get JWT Token
     ↓
Admin Dashboard (Port 3000)
     ↓
Use Token for Admin API (Port 5001)
     ↓
Shared Database (153.92.15.31:3306)
     ↓
Device Activation / User Management / System Monitoring
```

---

## Next: Adding Design

The dashboard is fully functional but has **no styling**. You can:

1. Add CSS files to `src/` folder
2. Use TailwindCSS: `npm install -D tailwindcss`
3. Use Material-UI: `npm install @mui/material`
4. Create custom CSS classes

All components use inline styles that can be replaced with CSS classes.
