# Frontend Deployment on Netlify - Complete Setup Guide

**Target Domain**: `https://gabaylakad.netlify.app`  
**Backend**: `https://gabaylakad-backend.onrender.com` (Render)  
**Date**: December 1, 2025

---

## ✅ Step 1: Prepare Your Repository

Your frontend is ready! The following files have been created/updated:

### Created Files:
- ✅ `netlify.toml` - Netlify configuration
- ✅ `.env.production` - Production environment variables

### Key Configuration:
```
Build Command: npm run build
Publish Directory: build
Node Version: 18
```

---

## 🚀 Step 2: Deploy to Netlify

### Option A: Connect via GitHub (Recommended)

1. **Go to https://netlify.com**
2. Click **"Sign up"** or **"Log in"**
   - Sign in with GitHub (easiest)
3. Click **"Add new site"** → **"Import an existing project"**
4. Select **"GitHub"**
5. Authorize Netlify to access your GitHub account
6. Find and select your repository: `NJLforthewin/gabay`
7. Click **"Import an existing project"**

### Step 3: Configure Build Settings

**Netlify will auto-detect** your settings from `netlify.toml`, but verify:

1. **Owner**: Your account
2. **Repository**: `gabay`
3. **Branch to deploy**: `main`
4. **Build command**: `npm run build`
5. **Publish directory**: `build`
6. Click **"Deploy site"**

---

## 🔧 Step 4: Set Environment Variables in Netlify

Even though `netlify.toml` has environment variables, it's better to set them in the dashboard for security:

1. Click on your deployed site
2. Go to **"Site Settings"** → **"Build & Deploy"** → **"Environment"**
3. Click **"Edit variables"** and add:

| Variable | Value |
|----------|-------|
| `REACT_APP_API_URL` | `https://gabaylakad-backend.onrender.com` |
| `REACT_APP_BACKEND_URL` | `https://gabaylakad-backend.onrender.com` |
| `REACT_APP_FRONTEND_URL` | `https://gabaylakad.netlify.app` |
| `REACT_APP_MAPBOX_TOKEN` | `pk.eyJ1Ijoia29raWEtMTEiLCJhIjoiY21odXFtaTRsMDNjNTJqcXA2YWx0aWljNiJ9.XkKqhoDO6qleSsRNINbfMw` |
| `NODE_VERSION` | `18` |
| `NODE_ENV` | `production` |

4. Click **"Save"**

---

## 📝 Step 5: Trigger Deployment

### Option 1: Push to GitHub (Auto-Deploy)
```bash
git add .
git commit -m "Add Netlify frontend configuration"
git push origin main
```

Netlify will **automatically deploy** when you push to main branch.

### Option 2: Manual Deploy in Netlify
1. Go to your Netlify site
2. Click **"Trigger deploy"** → **"Deploy site"**

---

## ⏳ Step 6: Wait for Build Completion

1. Go to **"Deploys"** tab in Netlify
2. Watch the build progress (takes ~3-5 minutes)
3. Look for:
   - ✅ `npm install` - completed
   - ✅ `npm run build` - completed
   - ✅ Deploy preview created
   - ✅ Site live at `https://gabaylakad.netlify.app`

### Build Logs
If there's an error, click on the deploy to see detailed logs.

---

## ✅ Step 7: Verify Deployment

### Check Site is Live
1. Open `https://gabaylakad.netlify.app` in browser
2. Should see your app loading

### Check API Connectivity
1. Open **Browser DevTools** (F12)
2. Go to **"Network"** tab
3. Interact with app (login, load data, etc.)
4. Look for API calls to:
   - `https://gabaylakad-backend.onrender.com/api/...` ✅

### Check Console for Errors
1. Open **Browser DevTools** (F12)
2. Go to **"Console"** tab
3. Should see no major errors
4. Look for successful Redux/API messages

---

## 🔗 Step 8: Update Backend CORS (Important!)

Your backend needs to allow requests from the Netlify frontend:

1. **Go to Render dashboard**
2. Click on **`gabaylakad-backend`** service
3. Go to **"Environment"**
4. Update `FRONTEND_ORIGIN`:
   ```
   FRONTEND_ORIGIN=https://gabaylakad.netlify.app
   ```
5. Update `FRONTEND_URL`:
   ```
   FRONTEND_URL=https://gabaylakad.netlify.app
   ```
6. Click **"Save"**
7. Render will **automatically redeploy** backend

---

## 📊 Step 9: Custom Domain (Optional)

To use a custom domain like `www.gabaylakad.com`:

1. Go to your Netlify site → **"Site Settings"**
2. Click **"Domain management"**
3. Click **"Add custom domain"**
4. Enter your domain: `gabaylakad.com`
5. Follow DNS setup instructions
6. Point your domain's DNS to Netlify's nameservers

---

## 🔒 Security Checklist

- [x] `.env.production` added to git (contains only public keys)
- [x] Sensitive data in Netlify environment variables
- [x] CORS configured correctly
- [x] Content Security Policy headers set
- [x] X-Frame-Options set to SAMEORIGIN
- [x] HTTPS enabled automatically

---

## 📱 Frontend Environment Variables Explained

| Variable | Purpose | Example |
|----------|---------|---------|
| `REACT_APP_BACKEND_URL` | Backend API endpoint | `https://gabaylakad-backend.onrender.com` |
| `REACT_APP_FRONTEND_URL` | Current frontend URL | `https://gabaylakad.netlify.app` |
| `REACT_APP_MAPBOX_TOKEN` | Mapbox API key | Your token |
| `REACT_APP_API_URL` | Alternative backend URL | Same as BACKEND_URL |
| `NODE_VERSION` | Node runtime version | `18` |
| `NODE_ENV` | Environment mode | `production` |

---

## 🐛 Troubleshooting

### Build Fails
- Check **Build logs** in Netlify Deploys
- Ensure `npm run build` works locally:
  ```bash
  cd gabaylakad-app/frontend
  npm install
  npm run build
  ```

### Blank Page
- Check **Console** (F12) for JavaScript errors
- Check **Network tab** - CSS/JS files loading?
- Check if REACT_APP variables are set

### API Calls Failing (CORS Error)
- Verify `FRONTEND_ORIGIN` in Render backend
- Verify backend is redeployed after CORS change
- Check browser console for exact error

### Mapbox Token Issues
- Verify `REACT_APP_MAPBOX_TOKEN` is correct
- Check Mapbox account has active token
- Verify token has proper scopes

---

## 📊 Deployment URLs

| Component | URL | Status |
|-----------|-----|--------|
| **Frontend** | https://gabaylakad.netlify.app | 🟢 Ready |
| **Backend** | https://gabaylakad-backend.onrender.com | 🟢 Live |
| **Database** | 153.92.15.31:3306 | 🟢 Configured |
| **Redis/Valkey** | Render (internal) | 🟢 Configured |

---

## ✨ Automated Deployment

Once set up, deployment is **automatic**:

1. You make changes locally
2. Push to `main` branch on GitHub
3. **Netlify automatically:**
   - Detects push
   - Runs `npm run build`
   - Deploys to production
   - Updates https://gabaylakad.netlify.app
4. **Deployment complete in 3-5 minutes**

---

## 📞 Next Steps

1. ✅ Commit frontend changes to GitHub
2. ✅ Connect GitHub to Netlify
3. ✅ Set environment variables in Netlify dashboard
4. ✅ Update backend CORS configuration
5. ✅ Test frontend at https://gabaylakad.netlify.app
6. ✅ Verify API connectivity
7. ✅ Monitor logs for errors

---

## 🎉 You're Done!

Your frontend is configured for automatic deployment to Netlify. Just push your code and watch it deploy! 🚀

