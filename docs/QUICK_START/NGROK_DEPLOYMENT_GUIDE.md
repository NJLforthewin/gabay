# 🚀 ngrok Deployment Guide - Share Local App with Team

This guide explains how to expose your local GabayLakad application to your teammates using ngrok.

---

## ⚠️ CRITICAL: Port Configuration

**DO NOT expose port 3000 (frontend)** - This will cause WebSocket and API errors!

**ALWAYS expose port 5000 (backend)** - This is where all API calls and WebSocket connections go.

---

## Step 1: Start Your Application

### Terminal 1 - Start Backend:
```bash
cd gabaylakad-app/backend
npm start
```
Backend runs on `http://localhost:5000`

### Terminal 2 - Start Frontend:
```bash
cd gabaylakad-app/frontend
npm start
```
Frontend runs on `http://localhost:3000`

### Terminal 3 - Start Redis (if needed):
```bash
redis-server
```

---

## Step 2: Expose Backend with ngrok

**Terminal 4 - Run ngrok on port 5000:**
```bash
ngrok http 5000
```

You'll see output like:
```
Session Status                online
Account                       <your-account>
Version                       3.x.x
Region                        us (United States)
Web Interface                 http://127.0.0.1:4040
Forwarding                    https://your-random-url.ngrok-free.dev -> http://localhost:5000

Visit http://127.0.0.1:4040 for ngrok web dashboard
```

**Copy the ngrok URL:** `https://your-random-url.ngrok-free.dev`

---

## Step 3: Update Environment Variables

### Backend (.env)
```env
FRONTEND_ORIGIN=https://your-random-url.ngrok-free.dev
FRONTEND_URL=https://your-random-url.ngrok-free.dev
```

### Frontend (.env)
```env
REACT_APP_BACKEND_URL=https://your-random-url.ngrok-free.dev
REACT_APP_FRONTEND_URL=https://your-random-url.ngrok-free.dev
```

---

## Step 4: Restart Applications

After updating .env files, restart both backend and frontend for changes to take effect.

---

## Step 5: Share URL with Teammates

Share the ngrok URL with your teammates:
```
https://your-random-url.ngrok-free.dev
```

They can now:
1. ✅ Access the app in their browser
2. ✅ Perform authentication (login, register)
3. ✅ Use real-time features (WebSocket connections)
4. ✅ Make API calls to backend

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────┐
│         Teammates' Browsers                      │
│  (Any device, any network)                       │
└────────────────┬────────────────────────────────┘
                 │
                 │ https://your-random-url.ngrok-free.dev
                 │
         ┌───────▼────────┐
         │   ngrok        │
         │  (Port 5000)   │
         └────────┬───────┘
                  │
                  │ http://localhost:5000
                  │
    ┌─────────────┴──────────────────┐
    │                                 │
    │   🖥️ Backend API                │
    │   (Port 5000)                  │
    │   - Authentication             │
    │   - API Endpoints              │
    │   - WebSocket Server           │
    │                                 │
    └─────────────┬──────────────────┘
                  │
    ┌─────────────▼──────────────────┐
    │ 💾 Database & Services         │
    │   - MySQL                      │
    │   - Redis                      │
    │   - LocationIQ API             │
    │                                 │
    └────────────────────────────────┘

Frontend (Port 3000) - Local use only, not exposed
```

---

## Troubleshooting

### ❌ Error: "CSP violation - connect-src blocked"
**Solution:** You're exposing port 3000 instead of 5000. Run `ngrok http 5000` instead.

### ❌ Error: "WebSocket connection failed"
**Solution:** 
1. Verify ngrok is running on port 5000
2. Check that `REACT_APP_BACKEND_URL` in frontend .env matches your ngrok URL
3. Restart frontend after changing .env

### ❌ Error: "API call blocked by CORS"
**Solution:**
1. Verify `FRONTEND_ORIGIN` in backend .env matches your ngrok URL
2. Restart backend after changing .env

### ❌ ngrok URL keeps changing
**Solution:** Use ngrok's paid plan for a reserved static subdomain, or update .env each time ngrok restarts.

---

## Local Development (No ngrok)

When developing locally without ngrok, ensure both .env files use localhost:

**Backend (.env):**
```env
FRONTEND_ORIGIN=http://localhost:3000
FRONTEND_URL=http://localhost:3000
```

**Frontend (.env):**
```env
REACT_APP_BACKEND_URL=http://localhost:5000
REACT_APP_FRONTEND_URL=http://localhost:3000
```

---

## Summary

| Scenario | Command | Backend .env | Frontend .env |
|----------|---------|--------------|---------------|
| **Local Dev** | `npm start` (both) | `localhost:3000` | `localhost:5000` |
| **Team Share** | `ngrok http 5000` | `https://your-url.ngrok-free.dev` | `https://your-url.ngrok-free.dev` |
| **Production** | Docker/Server deploy | Production URL | Production URL |

---

## Ports Reference

| Port | Service | Purpose |
|------|---------|---------|
| **3000** | Frontend (React) | User Interface |
| **5000** | Backend API | Authentication, APIs, WebSocket |
| **6379** | Redis | Cache & Token Blacklist |
| **3306** | MySQL | Database |
| **4040** | ngrok Dashboard | Monitor ngrok traffic |

---

## Important Notes

✅ **Always test WebSocket connections** after deploying with ngrok
✅ **CSP headers are auto-configured** for ngrok domains
✅ **Keep backend and frontend in sync** with matching URLs
✅ **Restart services** after changing .env files
✅ **Use HTTPS (wss://)** for WebSocket over ngrok

