# UI Not Showing - Debugging Guide

## What We Know

✅ **Backend is working perfectly:**
- Login succeeds: `[LOGIN] ✓ SUCCESS | UserId: 24`
- Token is valid: `[AUTH-MIDDLEWARE] ✓ TOKEN VALID`
- Profile data loaded: `[PROFILE-API] ✓ SUCCESS | Name: test test | Serial: GL001`
- Response code: `200 OK`

❓ **Frontend is not displaying the data**

## Diagnosis Questions

Please answer these to help debug:

### 1. **After login, what page/screen appears?**
   - [ ] Blank white page
   - [ ] Dashboard appears but empty
   - [ ] Dashboard appears with some data but not user profile
   - [ ] Other: _______________

### 2. **Open browser DevTools (F12) and check:**

   **Console tab:**
   ```
   - Are there any error messages (in red)?
   - If yes, what do they say?
   - Type this: localStorage or sessionStorage, do you see 'accessToken' and 'refreshToken'?
   ```

   **Network tab:**
   ```
   - Filter by "XHR" or "Fetch"
   - Do you see GET /api/profile returning 200?
   - What is the response data? (Click on the request and check Response tab)
   ```

   **Application/Storage tab:**
   ```
   - Do you see these in Session Storage?
     * accessToken
     * refreshToken
     * userId
     * deviceSerial
   ```

## Common Issues & Fixes

### Issue 1: Page Redirects to Login Instead of Dashboard
**Symptom:** After login, automatically sent back to login page
**Cause:** Token not persisted or not being read
**Check:**
```javascript
// In browser console, type:
sessionStorage.getItem('accessToken')  // Should show token, not null
localStorage.getItem('accessToken')    // Should show token if "Remember Me" was checked
```
**Fix:**
- Ensure token is stored BEFORE redirect (already done in Login.tsx)
- Check MainLayout is reading from both sessionStorage and localStorage

### Issue 2: Dashboard Shows but Profile Data Empty
**Symptom:** Dashboard loads but no user name, no serial number visible
**Cause:** UserContext not properly passed or data not rendered
**Check in DevTools Console:**
```javascript
// Check what's in storage
sessionStorage.getItem('userId')      // Should be "24"
sessionStorage.getItem('deviceSerial') // Should be "GL001"
```
**Fix:**
- Profile data may need to be refetched after context is available
- Check Dashboard.tsx is consuming UserContext properly

### Issue 3: Profile API Returns 200 but Data Doesn't Appear
**Symptom:** Network tab shows GET /api/profile 200, response looks good, but UI blank
**Cause:** Component not re-rendering with new data or missing display logic
**Check in DevTools Console:**
```javascript
// Type this to test data flow
{
  const token = sessionStorage.getItem('accessToken');
  console.log('Token exists:', !!token);
  fetch('/api/profile', {
    headers: { 'Authorization': `Bearer ${token}` }
  }).then(r => r.json()).then(d => console.log('Profile data:', d));
}
```
**Fix:**
- Ensure state update triggers re-render
- Check component is actually using the data variable in JSX

## Debug Steps to Follow

### Step 1: Check Storage
Open browser DevTools → Application → Storage (or Session Storage)
```
Look for:
✓ accessToken: (should be a long JWT string)
✓ refreshToken: (should be present)
✓ userId: "24"
✓ deviceSerial: "GL001"
✓ serialNumber: "GL001"
```

### Step 2: Check Network Response
Open DevTools → Network tab → Reload page → Login
```
Look for these calls:
1. POST /api/auth/login → Should return { token: "...", refreshToken: "...", userId: 24 }
2. GET /api/profile → Should return full user object with name, serial_number, etc.
```

Copy the response body of the profile call - what does it contain?

### Step 3: Check Console for Errors
Open DevTools → Console tab
```
Are there any red error messages?
If yes, copy the full error text
```

### Step 4: Test Manual Fetch
In browser DevTools Console, run:
```javascript
const token = sessionStorage.getItem('accessToken');
fetch('https://gabay-backend.onrender.com/api/profile', {
  headers: { 'Authorization': `Bearer ${token}` }
})
.then(r => r.json())
.then(d => console.log('Got profile data:', d))
.catch(e => console.error('Error:', e));
```
What does it log?

## Current Code Analysis

### Login.tsx - Correct Order ✅
```typescript
// 1. Store tokens
sessionStorage.setItem('accessToken', data.token);
// 2. Call profile API (tokens now available)
const profileRes = await fetchWithAuth(`${backendUrl}/api/profile`);
// 3. Set context
setUser(profileData);
// 4. Redirect
navigate('/dashboard');
```

### MainLayout.tsx - Also Fetches Profile ✅
```typescript
const [user, setUser] = useState<UserType | null>(null);

useEffect(() => {
  async function fetchUser() {
    const token = sessionStorage.getItem('accessToken') || localStorage.getItem('accessToken');
    const res = await fetchWithAuth('/api/profile');
    const data = await res.json();
    setUser(data);  // ← Updates context with profile data
  }
  fetchUser();
}, []);
```
This should be getting the profile data.

### Dashboard.tsx - Uses UserContext ✅
```typescript
const { user: contextUser, setUser: setContextUser } = useContext(UserContext);
const user = contextUser || data?.user || {};
// Renders using: user?.serial_number, user?.blind_full_name, etc.
```

## Most Likely Issue

**Scenario:** Frontend is building/deploying but not the latest version

Check:
1. Did the frontend actually redeploy after the commit?
2. Do a hard refresh: `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)
3. Clear cache: DevTools → Application → Clear site data

If still not working after hard refresh, the frontend might not be fully deployed yet.

## Quick Test

If you can access the browser console right now, run:
```javascript
// 1. Check token exists
console.log('Token:', sessionStorage.getItem('accessToken')?.slice(0, 50) + '...');

// 2. Manually fetch profile
fetch('/api/profile', {
  headers: { 'Authorization': `Bearer ${sessionStorage.getItem('accessToken')}` }
})
.then(r => r.json())
.then(d => {
  console.log('Profile Name:', d.first_name, d.last_name);
  console.log('Profile Serial:', d.serial_number);
  console.log('Full Data:', d);
});

// 3. Check React DevTools (if installed)
// Look for UserContext → user value → should contain profile data
```

## What to Report Back

If data is still not showing, please provide:
1. **What page appears after login?** (dashboard, blank, error?)
2. **Results of Step 1-4 above** (storage contents, network response, console errors)
3. **Screenshot of DevTools Network tab** showing the profile API response
4. **Output of the manual fetch test** above

This will help pinpoint exactly where the data is getting lost between backend and UI.

---

## Expected Behavior (After Fix)

After login you should see:
- ✅ Dashboard page loads
- ✅ User name visible (test test)
- ✅ Device serial visible (GL001)
- ✅ All dashboard cards with data
- ✅ Profile accessible from menu
- ✅ No console errors

If you're not seeing this, the frontend may not be displaying the data that the backend is correctly providing.
