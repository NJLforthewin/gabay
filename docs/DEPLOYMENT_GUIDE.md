# GabayLakad Deployment Guide
## Render (Backend) + Netlify (Frontend) + SQL Server

---

## Part 1: Prepare Backend for Render Deployment

### Step 1: Update Backend Environment Variables

Create `.env.production` in `gabaylakad-app/backend/`:

```env
# ============================================
# DATABASE CONFIGURATION (SQL Server)
# ============================================
DB_HOST=your-sql-server-hostname.database.windows.net
DB_USER=your-username@your-server
DB_PASSWORD=your-strong-password
DB_NAME=u875409848_sancija
DB_PORT=1433

# ============================================
# SERVER CONFIGURATION
# ============================================
PORT=5000
JWT_SECRET=generate-with-node-e-crypto-strong-secret
NODE_ENV=production

# CORS & Frontend URLs
FRONTEND_ORIGIN=https://your-netlify-domain.netlify.app
FRONTEND_URL=https://your-netlify-domain.netlify.app
RESET_PASSWORD_PATH=/reset-password

# ============================================
# EMAIL CONFIGURATION (Production)
# ============================================
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-specific-password
ADMIN_EMAIL=gabaylakad.admin@example.com

# ============================================
# EXTERNAL APIs
# ============================================
LOCATIONIQ_API_KEY=your-locationiq-api-key
LOCATIONIQ_BASE_URL=https://us1.locationiq.com
NOMINATIM_API_URL=https://nominatim.openstreetmap.org

# ============================================
# DATA SIMULATOR (Optional)
# ============================================
SIMULATOR_BACKEND_URL=https://your-render-backend-url.onrender.com
```

**To generate strong JWT_SECRET:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Step 2: Check Backend package.json

Ensure your `gabaylakad-app/backend/package.json` has:

```json
{
  "name": "gabaylakad-backend",
  "version": "1.0.0",
  "description": "GabayLakad Backend API",
  "main": "dist/app.js",
  "scripts": {
    "start": "node dist/app.js",
    "build": "tsc",
    "dev": "ts-node src/app.ts",
    "simulate": "node dist/utils/dataSimulator.js"
  },
  "engines": {
    "node": ">=18.0.0"
  },
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "dotenv": "^17.2.3",
    "mssql": "^9.0.0",
    "socket.io": "^4.8.1",
    "nodemailer": "^7.0.6",
    "jsonwebtoken": "^9.1.2",
    "redis": "^5.8.3",
    "axios": "^1.6.0"
  },
  "devDependencies": {
    "typescript": "^5.2.2",
    "@types/express": "^4.17.17",
    "@types/node": "^20.4.5",
    "@types/cors": "^2.8.13",
    "ts-node": "^10.9.1"
  }
}
```

### Step 3: Create Render Configuration File

Create `render.yaml` in the root of `gabaylakad-app/backend/`:

```yaml
services:
  - type: web
    name: gabaylakad-backend
    runtime: node
    plan: starter
    buildCommand: npm install && npm run build
    startCommand: npm start
    envVars:
      - key: NODE_ENV
        value: production
      - key: DB_HOST
        scope: shared
      - key: DB_USER
        scope: shared
      - key: DB_PASSWORD
        scope: shared
      - key: DB_NAME
        value: u875409848_sancija
      - key: JWT_SECRET
        scope: shared
      - key: FRONTEND_ORIGIN
        scope: shared
      - key: EMAIL_HOST
        value: smtp.gmail.com
      - key: EMAIL_PORT
        value: "587"
      - key: LOCATIONIQ_API_KEY
        scope: shared
```

---

## Part 2: Deploy Backend on Render

### Step 1: Create Render Account
1. Go to https://render.com
2. Sign up with GitHub account (recommended)
3. Connect your GitHub repository

### Step 2: Create New Web Service

1. Click **"New +"** → **"Web Service"**
2. Select your GitHub repository
3. Configure:
   - **Name**: `gabaylakad-backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Plan**: Free or Starter

### Step 3: Add Environment Variables in Render

1. In Service Settings → **"Environment"**
2. Add all variables from `.env.production`:

```
DB_HOST=your-sql-server.database.windows.net
DB_USER=your-username@your-server
DB_PASSWORD=your-password
DB_NAME=u875409848_sancija
DB_PORT=1433
JWT_SECRET=your-generated-secret
NODE_ENV=production
FRONTEND_ORIGIN=https://your-netlify-app.netlify.app
FRONTEND_URL=https://your-netlify-app.netlify.app
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
ADMIN_EMAIL=admin@gabaylakad.com
LOCATIONIQ_API_KEY=your-key
LOCATIONIQ_BASE_URL=https://us1.locationiq.com
NOMINATIM_API_URL=https://nominatim.openstreetmap.org
```

### Step 4: Deploy

1. Click **"Create Web Service"**
2. Wait for deployment to complete
3. Get your backend URL: `https://gabaylakad-backend.onrender.com`

> ⚠️ **Free tier on Render spins down after 15 minutes of inactivity. Upgrade to Starter ($7/month) for 24/7 uptime.**

### Step 5: Test Backend

```bash
curl https://your-backend-url.onrender.com/api/health
```

---

## Part 3: Update Frontend for Netlify

### Step 1: Update Frontend .env.production

Create `gabaylakad-app/frontend/.env.production`:

```env
# ============================================
# API & SERVER CONFIGURATION
# ============================================
REACT_APP_API_URL=https://your-render-backend-url.onrender.com
REACT_APP_BACKEND_URL=https://your-render-backend-url.onrender.com
REACT_APP_FRONTEND_URL=https://your-netlify-domain.netlify.app

# ============================================
# MAPBOX CONFIGURATION
# ============================================
REACT_APP_MAPBOX_TOKEN=your-mapbox-token

# ============================================
# EXTERNAL SERVICES
# ============================================
REACT_APP_AVATAR_API_URL=https://ui-avatars.com/api
REACT_APP_LEAFLET_CDN_URL=https://unpkg.com/leaflet@1.9.4/dist
REACT_APP_OSM_TILE_URL=https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png
REACT_APP_OSM_BASE_URL=https://www.openstreetmap.org
REACT_APP_GOOGLE_MAPS_BASE_URL=https://www.google.com/maps

# ============================================
# CDN SERVICES
# ============================================
REACT_APP_CDN_JSDELIVR=https://cdn.jsdelivr.net
REACT_APP_CDN_CLOUDFLARE=https://cdnjs.cloudflare.com
REACT_APP_FONTS_GOOGLEAPIS=https://fonts.googleapis.com
REACT_APP_FONTS_GSTATIC=https://fonts.gstatic.com
```

### Step 2: Create Netlify Configuration

Create `gabaylakad-app/frontend/netlify.toml`:

```toml
[build]
  command = "npm run build"
  publish = "build"

[build.environment]
  NODE_VERSION = "18"
  REACT_APP_BACKEND_URL = "https://your-render-backend-url.onrender.com"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "SAMEORIGIN"
    X-Content-Type-Options = "nosniff"
    X-XSS-Protection = "1; mode=block"
    Referrer-Policy = "strict-origin-when-cross-origin"

[[headers]]
  for = "/api/*"
  [headers.values]
    Access-Control-Allow-Credentials = "true"
```

### Step 3: Update Frontend package.json

Ensure build script exists:

```json
{
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build",
    "test": "react-scripts test",
    "eject": "react-scripts eject"
  }
}
```

---

## Part 4: Deploy Frontend on Netlify

### Step 1: Connect to Netlify

1. Go to https://netlify.com
2. Click **"Add new site"** → **"Import an existing project"**
3. Select **"GitHub"**
4. Authorize and select your repository

### Step 2: Configure Build Settings

1. **Build command**: `npm run build`
2. **Publish directory**: `build`
3. **Node version**: `18.x`

### Step 3: Add Environment Variables

1. Go to **Site Settings** → **"Build & Deploy"** → **"Environment"**
2. Add:

```
REACT_APP_BACKEND_URL=https://your-render-backend-url.onrender.com
REACT_APP_MAPBOX_TOKEN=your-mapbox-token
```

### Step 4: Deploy

1. Click **"Deploy site"**
2. Wait for build to complete (~3-5 minutes)
3. Get your frontend URL: `https://your-app-name.netlify.app`

---

## Part 5: Configure SQL Server Access

### Step 1: Allowlist Render IP

1. Log into Azure Portal (if using Azure SQL)
2. Go to your SQL Server → **"Firewalls and virtual networks"**
3. Add Render's IP address:
   - Get IP from Render logs (check during first deploy)
   - Or allow all IPs: `0.0.0.0 - 255.255.255.255` (less secure)

### Step 2: Test Database Connection

From Render logs, verify connection:
```
Successfully connected to database
```

---

## Part 6: Post-Deployment Verification

### ✅ Backend Checks

1. **API Health**:
   ```bash
   curl https://your-backend.onrender.com/api/health
   ```

2. **Database Connection**:
   - Check Render logs for connection success
   - Verify migrations ran successfully

3. **CORS Configuration**:
   - Frontend origin is whitelisted
   - Test from frontend in browser

### ✅ Frontend Checks

1. **Build Success**:
   - Visit `https://your-app.netlify.app`
   - Check Netlify build logs for errors

2. **API Connectivity**:
   - Open browser DevTools (F12)
   - Check Network tab for API calls
   - Verify calls go to Render backend URL

3. **Feature Tests**:
   - Login/Register
   - Location tracking
   - Real-time updates
   - File export

---

## Part 7: SSL/HTTPS & Custom Domain

### Frontend (Netlify)

1. **Automatic HTTPS**: Enabled by default
2. **Custom Domain**:
   - Go to **Site Settings** → **"Domain management"**
   - Click **"Add custom domain"**
   - Follow DNS setup instructions

### Backend (Render)

1. **Automatic HTTPS**: Enabled by default
2. **Custom Domain**:
   - Go to **Settings** → **"Custom Domains"**
   - Add domain and update DNS

---

## Part 8: Monitoring & Troubleshooting

### Monitor Logs

**Render Backend Logs**:
- Go to Service → **"Logs"**
- Filter by errors/warnings

**Netlify Frontend Logs**:
- Go to Site → **"Deploys"**
- Check build logs and deployment status

### Common Issues

| Issue | Solution |
|-------|----------|
| **Deploy fails** | Check `npm run build` locally first |
| **API 503 errors** | Render free tier may be spinning down; upgrade to Starter |
| **Database connection timeout** | Verify firewall rules in SQL Server |
| **CORS errors** | Check `FRONTEND_ORIGIN` in backend .env |
| **Blank frontend** | Check `REACT_APP_BACKEND_URL` in frontend .env |

---

## Part 9: Continuous Deployment

### Auto-Deploy on GitHub Push

**Already enabled!** Any push to main branch will:
1. ✅ Rebuild and deploy backend on Render
2. ✅ Rebuild and deploy frontend on Netlify

---

## Quick Reference

| Component | Service | URL | Cost |
|-----------|---------|-----|------|
| **Backend** | Render | https://gabaylakad-backend.onrender.com | Free (with limitations) / $7+/mo |
| **Frontend** | Netlify | https://gabaylakad.netlify.app | Free / $12+/mo |
| **Database** | SQL Server | Your existing server | Existing |

---

## Next Steps

1. ✅ Generate JWT_SECRET
2. ✅ Configure .env files (backend + frontend)
3. ✅ Deploy backend on Render
4. ✅ Deploy frontend on Netlify
5. ✅ Configure SQL Server firewall
6. ✅ Test all features
7. ✅ Set up custom domains (optional)
8. ✅ Monitor logs regularly

---

## Support Resources

- **Render Docs**: https://render.com/docs
- **Netlify Docs**: https://docs.netlify.com
- **SQL Server Connection**: https://learn.microsoft.com/en-us/sql/connect/node-js/node-js-driver-for-sql-server
- **GitHub Integration**: https://docs.github.com/en/deployment

---

**Last Updated**: November 30, 2025
