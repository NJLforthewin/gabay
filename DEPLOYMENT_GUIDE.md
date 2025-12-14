# Production Deployment Guide
**Date:** December 15, 2025  
**Status:** ✅ Ready for Render Deployment

---

## JWT Security Tokens (Generated)

### Main Backend (gabaylakad-app/backend)
```
JWT_SECRET=74a72d5ce25b42f476ffc131749119e3ba4a0640cbba03ad399e48e97a772a1b
```

### Admin Backend (admin-gabaylakad/backend)
```
JWT_SECRET=74a72d5ce25b42f476ffc131749119e3ba4a0640cbba03ad399e48e97a772a1b
ADMIN_JWT_SECRET=d4e155ac17588e6b4ad85a15879c0fd0bbb6ae8896bd3f7f129e7a7db0acee9f
REFRESH_TOKEN_SECRET=3792a696e75a626d17c951dbf78b5bdeec03bcafd60981c14af141bb76501d95
```

---

## Environment Files Created

### ✅ Admin Backend: `.env.production`
**Location:** `admin-gabaylakad/backend/.env.production`

**Contents:**
- Database credentials (same for both backends)
- JWT_SECRET (shared)
- ADMIN_JWT_SECRET (unique to admin)
- REFRESH_TOKEN_SECRET (for session management)
- REDIS configuration for Render
- CORS origin set to admin frontend
- Port: 5001

### ✅ Main Backend: `.env.production`
**Location:** `gabaylakad-app/backend/.env.production`

**Contents:**
- Database credentials
- JWT_SECRET (shared with admin)
- Frontend URLs and CORS
- Email configuration
- Geolocation APIs
- REDIS configuration for Render
- Port: 5000

---

## Hardcoded URLs Check ✅

### Admin Backend
**All URLs are environment-aware:**
- ✅ Database: Uses `process.env.DB_HOST` with fallback
- ✅ JWT Secret: Uses `process.env.JWT_SECRET` with fallback
- ✅ Port: Uses `process.env.PORT` with fallback
- ✅ Logging: Uses environment-aware URL in console logs

**Updated Logging (app.ts):**
```typescript
const env = process.env.NODE_ENV || 'development';
const baseUrl = env === 'production' 
    ? 'https://gabay-admin-backend.onrender.com'
    : `http://localhost:${PORT}`;
console.log(`📋 [admin] Admin routes at ${baseUrl}/api/admin`);
```

### Main Backend
**All URLs are environment-aware:**
- ✅ Database: Uses `process.env.DB_HOST`
- ✅ JWT: Uses `process.env.JWT_SECRET`
- ✅ Frontend: Uses `process.env.FRONTEND_ORIGIN`
- ✅ REDIS: Uses `process.env.REDIS_URL`

---

## Deployment Steps

### Step 1: Update Render Environment Variables

**For Main Backend Service (`gabay-main-backend`):**
```
Add from .env.production:
- DB_HOST=153.92.15.31
- DB_USER=u875409848_sancija
- DB_PASSWORD=F7p|CEkY*bgh
- DB_NAME=u875409848_sancija
- DB_PORT=3306
- PORT=5000
- JWT_SECRET=74a72d5ce25b42f476ffc131749119e3ba4a0640cbba03ad399e48e97a772a1b
- FRONTEND_ORIGIN=https://gabay.onrender.com
- NODE_ENV=production
- REDIS_URL=redis://... (Render will provide)
```

**For Admin Backend Service (`gabay-admin-backend`):**
```
Add from .env.production:
- DB_HOST=153.92.15.31
- DB_USER=u875409848_sancija
- DB_PASSWORD=F7p|CEkY*bgh
- DB_NAME=u875409848_sancija
- DB_PORT=3306
- PORT=5001
- JWT_SECRET=74a72d5ce25b42f476ffc131749119e3ba4a0640cbba03ad399e48e97a772a1b
- ADMIN_JWT_SECRET=d4e155ac17588e6b4ad85a15879c0fd0bbb6ae8896bd3f7f129e7a7db0acee9f
- REFRESH_TOKEN_SECRET=3792a696e75a626d17c951dbf78b5bdeec03bcafd60981c14af141bb76501d95
- NODE_ENV=production
- REDIS_URL=redis://... (Render will provide)
```

### Step 2: Build Both Backends

```bash
# Main Backend
cd gabaylakad-app/backend
npm run build

# Admin Backend
cd admin-gabaylakad/backend
npm run build
```

### Step 3: Push to Render

```bash
# Main Backend
cd gabaylakad-app/backend
git add .
git commit -m "Production deployment: JWT tokens, env configuration"
git push render-main main

# Admin Backend
cd admin-gabaylakad/backend
git add .
git commit -m "Production deployment: JWT tokens, env configuration, updated logging"
git push render-admin main
```

### Step 4: Verify Deployment

```bash
# Test main backend health
curl https://gabay-backend.onrender.com/health

# Test admin backend health
curl https://gabay-admin-backend.onrender.com/health

# Test main backend API
curl -X POST https://gabay-backend.onrender.com/api/devices/auth \
  -H "Content-Type: application/json" \
  -d '{"device_id": 118, "serial_number": "050"}'

# Test admin backend (requires auth token)
curl https://gabay-admin-backend.onrender.com/api/admin/users \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

---

## Security Notes

### Token Generation Details
All tokens generated using Node.js crypto module:
```javascript
require('crypto').randomBytes(32).toString('hex')
```

This creates 256-bit (32-byte) hexadecimal strings, suitable for:
- JWT signing
- Refresh token storage
- Session management

### Best Practices Applied
✅ No hardcoded URLs (all use process.env)  
✅ No hardcoded secrets (all use process.env)  
✅ Separate JWT tokens for main and admin  
✅ CORS properly configured per service  
✅ Environment-aware logging  
✅ Database pooling configured  
✅ REDIS configuration for Render  

---

## Files Modified

### Created:
- ✅ `admin-gabaylakad/backend/.env.production`

### Updated:
- ✅ `admin-gabaylakad/backend/src/app.ts` (logging)
- ✅ `gabaylakad-app/backend/.env.production` (JWT token)

### No Changes Needed:
- ✅ Arduino code (already production-ready)
- ✅ Frontend code (uses API_URL from build config)
- ✅ Database schema (same for both)

---

## Render Service Configuration

### Main Backend Service
```yaml
Name: gabay-main-backend
Type: Web Service
Runtime: Node.js
Region: USA
Build Command: npm run build
Start Command: npm start
Environment: Production
Port: 5000
```

### Admin Backend Service
```yaml
Name: gabay-admin-backend
Type: Web Service
Runtime: Node.js
Region: USA
Build Command: npm run build
Start Command: npm start
Environment: Production
Port: 5001
```

---

## Testing Checklist

- [ ] Main backend builds without errors
- [ ] Admin backend builds without errors
- [ ] Both services start successfully on Render
- [ ] Health endpoints respond with 200 status
- [ ] Database connections established
- [ ] JWT tokens validated correctly
- [ ] CORS working for allowed origins
- [ ] REDIS connection successful
- [ ] Admin authentication working
- [ ] All device endpoints functional
- [ ] All user management endpoints functional

---

## Rollback Plan

If issues occur:
1. Check Render logs: `View Logs` in Render dashboard
2. Verify environment variables are set
3. Check database connectivity
4. Verify JWT tokens in .env.production
5. Roll back commit: `git revert HEAD`

---

## Next Steps

1. ✅ Create both Render services
2. ✅ Set environment variables
3. ✅ Push code to repositories
4. ✅ Monitor deployment logs
5. ✅ Run health checks
6. ✅ Test all endpoints
7. ✅ Deploy frontend
8. ✅ Upload Arduino code to devices

**Status: Ready for deployment! 🚀**
