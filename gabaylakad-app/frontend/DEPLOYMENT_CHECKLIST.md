# Netlify Frontend Deployment Checklist

**Frontend Domain**: `https://gabaylakad.netlify.app`  
**Status**: ✅ Ready to Deploy

---

## ✅ Pre-Deployment Checklist

### Local Testing
- [ ] Run `npm run build` locally and verify no errors
- [ ] Test app locally with production backend URL (optional)
- [ ] Verify all images load
- [ ] Verify all CSS/fonts load correctly
- [ ] Check for console errors (F12)

### Code & Configuration
- [x] `netlify.toml` created ✅
- [x] `.env.production` created ✅
- [x] `.gitignore` includes `.env` files ✅
- [x] No hardcoded API URLs ✅
- [x] All environment variables in `.env.production` ✅

### Git & Repository
- [ ] All changes committed locally
- [ ] Branch is `main`
- [ ] Repository is public or connected to GitHub

---

## 🚀 Deployment Steps

### 1. Push to GitHub
```bash
git add .
git commit -m "Add Netlify frontend deployment configuration"
git push origin main
```
- [ ] Verify push successful

### 2. Create/Login Netlify Account
- [ ] Go to https://netlify.com
- [ ] Sign up with GitHub (easiest)
- [ ] Authorize GitHub access

### 3. Connect Repository
- [ ] Click "Add new site" → "Import an existing project"
- [ ] Select "GitHub"
- [ ] Select `NJLforthewin/gabay` repository
- [ ] Verify settings:
  - [ ] Build command: `npm run build`
  - [ ] Publish directory: `build`
  - [ ] Node version: 18
- [ ] Click "Deploy site"

### 4. Monitor Build
- [ ] Go to "Deploys" tab
- [ ] Watch build progress
- [ ] Build should complete in 3-5 minutes
- [ ] Look for "Site is live" message

### 5. Add Environment Variables
- [ ] Go to "Site Settings" → "Build & Deploy" → "Environment"
- [ ] Add these variables (click "Edit variables"):

```
REACT_APP_API_URL=https://gabaylakad-backend.onrender.com
REACT_APP_BACKEND_URL=https://gabaylakad-backend.onrender.com
REACT_APP_FRONTEND_URL=https://gabaylakad.netlify.app
REACT_APP_MAPBOX_TOKEN=pk.eyJ1Ijoia29raWEtMTEiLCJhIjoiY21odXFtaTRsMDNjNTJqcXA2YWx0aWljNiJ9.XkKqhoDO6qleSsRNINbfMw
NODE_VERSION=18
NODE_ENV=production
```

- [ ] Click "Save"
- [ ] Trigger redeploy

### 6. Update Backend CORS
- [ ] Go to Render dashboard
- [ ] Click `gabaylakad-backend` service
- [ ] Go to "Environment"
- [ ] Update `FRONTEND_ORIGIN`:
  ```
  FRONTEND_ORIGIN=https://gabaylakad.netlify.app
  ```
- [ ] Update `FRONTEND_URL`:
  ```
  FRONTEND_URL=https://gabaylakad.netlify.app
  ```
- [ ] Click "Save"
- [ ] Monitor backend redeploy

---

## ✅ Post-Deployment Verification

### Verify Site is Live
- [ ] Open https://gabaylakad.netlify.app in browser
- [ ] Page loads without errors
- [ ] App is functional and responsive

### Check API Connectivity
- [ ] Open DevTools (F12)
- [ ] Go to "Network" tab
- [ ] Interact with app (login, navigate, etc.)
- [ ] Verify API calls go to:
  ```
  https://gabaylakad-backend.onrender.com/api/...
  ```
- [ ] All API requests return 200 status (or expected status)

### Check Security Headers
- [ ] Open DevTools → Network tab
- [ ] Click on HTML request
- [ ] Go to "Headers" tab
- [ ] Verify these headers present:
  - [ ] `x-frame-options: SAMEORIGIN`
  - [ ] `x-content-type-options: nosniff`
  - [ ] `x-xss-protection: 1; mode=block`

### Check Console for Errors
- [ ] Open DevTools (F12)
- [ ] Go to "Console" tab
- [ ] Should see no red error messages
- [ ] Test key features:
  - [ ] Login works
  - [ ] Data loads from backend
  - [ ] Maps display correctly
  - [ ] PDF export works
  - [ ] Real-time updates work

### Performance Check
- [ ] Open DevTools → Lighthouse
- [ ] Run performance audit
- [ ] Performance should be 70+ (good for React app)
- [ ] Check for any warnings

---

## 🔧 Troubleshooting

### Build Failed
- [ ] Check "Deploys" tab for error logs
- [ ] Look for specific error messages
- [ ] Try running locally:
  ```bash
  npm install
  npm run build
  ```
- [ ] Fix errors and push new commit

### Blank Page / Not Loading
- [ ] Check browser console (F12) for errors
- [ ] Check Network tab - are assets loading?
- [ ] Verify environment variables are set
- [ ] Check REACT_APP_BACKEND_URL is correct

### API Calls Failing (CORS Error)
- [ ] Check backend CORS is updated
- [ ] Backend FRONTEND_ORIGIN should include https://gabaylakad.netlify.app
- [ ] Verify backend is redeployed
- [ ] Check browser console for exact error

### Mapbox Not Working
- [ ] Verify REACT_APP_MAPBOX_TOKEN is set
- [ ] Check Mapbox account is active
- [ ] Verify token has proper scopes
- [ ] Check browser console for Mapbox errors

### Slow Performance
- [ ] Check Network tab for large files
- [ ] Verify CDN URLs are accessible
- [ ] Check for unnecessary console.logs
- [ ] Consider code splitting (React.lazy)

---

## 📊 Final Status

| Item | Status | Details |
|------|--------|---------|
| Frontend Code | ✅ Ready | All code committed |
| Configuration | ✅ Ready | netlify.toml created |
| Environment | ✅ Ready | .env.production created |
| Backend | ✅ Live | https://gabaylakad-backend.onrender.com |
| Database | ✅ Connected | 153.92.15.31:3306 |
| Redis | ✅ Configured | Render Valkey |

---

## 🎯 Success Criteria

You're done when:
- ✅ Frontend is live at https://gabaylakad.netlify.app
- ✅ Page loads and displays correctly
- ✅ API calls work (check Network tab)
- ✅ Login/Auth works
- ✅ No console errors (F12)
- ✅ Maps display correctly
- ✅ Real-time updates work (if applicable)

---

## 📞 Quick Links

- **Netlify Dashboard**: https://app.netlify.com
- **Render Dashboard**: https://dashboard.render.com
- **GitHub**: https://github.com/NJLforthewin/gabay
- **Frontend URL**: https://gabaylakad.netlify.app
- **Backend URL**: https://gabaylakad-backend.onrender.com

---

**Ready to deploy? Let's go! 🚀**

