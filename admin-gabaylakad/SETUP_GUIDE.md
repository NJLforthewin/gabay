# Admin Dashboard Setup & Running Guide

This guide walks through setting up and running the complete Gabaylakad Admin System (backend + frontend).

## Project Structure

```
Admin-gabaylakad/
├── backend/          # Express.js admin API (port 5001)
│   ├── src/
│   ├── package.json
│   └── tsconfig.json
└── frontend/         # React admin dashboard (port 3000)
    ├── src/
    ├── public/
    ├── package.json
    └── vite.config.ts
```

## Prerequisites

- Node.js 16+ and npm 8+
- MySQL database at 153.92.15.31:3306
- Main Gabaylakad backend running on port 5000 (for authentication)

## Step 1: Setup Admin Backend (Port 5001)

### Install Dependencies

```bash
cd Admin-gabaylakad/backend
npm install
```

### Configure Environment

Create/update `.env`:
```
PORT=5001
DB_HOST=153.92.15.31
DB_PORT=3306
DB_USER=u875409848_sancija
DB_PASSWORD=Gabaylakad123
DB_NAME=u875409848_sancija
JWT_SECRET=supersecret
```

### Build & Start

```bash
npm run build
npm start
```

**Expected Output:**
```
Server running on port 5001
Database connection pool initialized
Admin backend ready
```

### Verify Admin Backend

Test the health endpoint:
```bash
curl http://localhost:5001/api/admin/health
```

Expected response:
```json
{
  "status": "OK",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

## Step 2: Setup Admin Frontend (Port 3000)

### Install Dependencies

```bash
cd Admin-gabaylakad/frontend
npm install
```

### Configure Environment

Create/update `.env`:
```
VITE_API_BASE_URL=http://localhost:5001
VITE_API_LOGIN_URL=http://localhost:5000/api/auth/login
```

### Start Development Server

```bash
npm run dev
```

**Expected Output:**
```
VITE v5.0.0 ready in 0 ms

➜  Local:   http://localhost:3000/
➜  press h to show help
```

## Step 3: Testing the Admin Dashboard

### 1. Access the Dashboard

Open browser and navigate to: **http://localhost:3000**

You should be redirected to the login page.

### 2. Login with Admin Credentials

- **Username/Email:** admin
- **Password:** admin123

### 3. Dashboard Overview

After login, you'll see the dashboard with:
- Total devices count
- Active/inactive device breakdown
- Total users count
- Verified users count
- Quick links to management pages

### 4. Navigate to Pages

**Devices Page** (`/devices`)
- View all devices with status
- Activate/deactivate devices
- See device serial numbers

**Users Page** (`/users`)
- View all users with details
- Verify unverified users
- Promote regular users to admins
- Demote admins back to regular users

**System Page** (`/system`)
- System health status
- Statistics overview (devices, users)
- Audit log of all admin actions
- Recent activity timeline

## API Endpoints (Port 5001)

All endpoints require:
- Header: `Authorization: Bearer {token}`
- User must be super_admin

### Device Management
- `GET /api/admin/devices` - List all devices
- `GET /api/admin/devices/stats/count` - Device statistics
- `GET /api/admin/devices/:id` - Get device details
- `POST /api/admin/devices/:id/activate` - Activate device
- `POST /api/admin/devices/:id/deactivate` - Deactivate device

### User Management
- `GET /api/admin/users` - List all users
- `GET /api/admin/users/stats/summary` - User statistics
- `GET /api/admin/users/:id` - Get user details
- `POST /api/admin/users/:id/verify` - Verify user
- `POST /api/admin/users/:id/promote-admin` - Make user admin
- `POST /api/admin/users/:id/demote-admin` - Remove admin privilege

### System Management
- `GET /api/admin/system/overview` - System statistics
- `GET /api/admin/system/audit-log` - View admin actions
- `GET /api/admin/system/device-diagnostics` - Device health details
- `GET /api/admin/system/health` - Health check

## Frontend Architecture

### Pages
- **LoginPage**: Admin authentication
- **DashboardPage**: Overview statistics
- **DeviceManagementPage**: Device activation/deactivation
- **UserManagementPage**: User verification and admin management
- **SystemOverviewPage**: System health and audit logs

### Components
- **Layout**: Sidebar navigation and main layout

### Services
- **api.ts**: Centralized API client with all 15 endpoints
- **AuthContext**: Authentication state management

## Common Issues & Solutions

### Issue: "Cannot connect to admin backend"
**Solution:** Make sure backend is running on port 5001
```bash
curl http://localhost:5001/api/admin/health
```

### Issue: "Unauthorized" error in frontend
**Solution:** Verify JWT token is being sent
- Check browser DevTools → Network tab
- Look for Authorization header in requests
- Verify user is super_admin role

### Issue: "Database connection failed"
**Solution:** Verify database connection
```bash
# Test from admin backend directory
node -e "
const mysql = require('mysql2/promise');
mysql.createConnection({
  host: '153.92.15.31',
  user: 'u875409848_sancija',
  password: 'Gabaylakad123',
  database: 'u875409848_sancija'
}).then(() => console.log('OK')).catch(e => console.log('Error:', e.message));
"
```

### Issue: Port already in use
**Solution:** Change port or kill process
```bash
# Find process on port
lsof -i :3000  # or :5001

# Kill process
kill -9 <PID>
```

## Production Deployment

### Build Frontend

```bash
cd Admin-gabaylakad/frontend
npm run build
```

Creates optimized `dist/` folder.

### Build Backend

```bash
cd Admin-gabaylakad/backend
npm run build
```

Creates optimized `dist/` folder.

### Environment Variables (Production)

Update `.env` files:

**Backend (.env)**
```
PORT=5001
DB_HOST=your-production-db-host
DB_PORT=3306
DB_USER=production_user
DB_PASSWORD=production_password
DB_NAME=production_db
JWT_SECRET=very-long-random-secret-key
```

**Frontend (.env)**
```
VITE_API_BASE_URL=https://your-admin-api.com
VITE_API_LOGIN_URL=https://your-main-api.com/api/auth/login
```

## Monitoring

### Admin Backend Logs
```bash
# In backend directory
npm start
# Look for error messages
```

### Frontend Errors
- Open browser DevTools (F12)
- Check Console tab for errors
- Check Network tab for failed API calls

### Database Monitoring
```bash
mysql -h 153.92.15.31 -u u875409848_sancija -p
# Check audit logs
SELECT * FROM admin_audit_logs ORDER BY timestamp DESC LIMIT 10;
```

## Development Workflow

### Terminal 1: Admin Backend
```bash
cd Admin-gabaylakad/backend
npm start
```

### Terminal 2: Admin Frontend
```bash
cd Admin-gabaylakad/frontend
npm run dev
```

### Terminal 3: Main Backend (if needed)
```bash
cd gabaylakad-app/backend
npm start
```

## Next Steps

1. ✅ Admin backend deployed on port 5001
2. ✅ Admin frontend running on port 3000
3. ✅ Device activation workflow active
4. ✅ User management and admin controls working
5. 🔄 Add styling/design to frontend (user to provide)
6. 🔄 Deploy to production when ready

## Support

For issues or questions:
- Check logs in admin backend (port 5001)
- Verify database connection
- Check browser DevTools for frontend errors
- Review API responses in Network tab
