# Testing Checklist - Login Caching Implementation

## Pre-Testing Setup

```bash
# 1. Build the frontend
npm run build

# 2. Clear browser cache
Ctrl+Shift+Delete (or Cmd+Shift+Delete on Mac)
Select "All time"
Clear browsing data, cookies, cache

# 3. Open browser dev tools
F12 (or Right-click → Inspect)

# 4. Go to Application tab (Chrome) or Storage tab (Firefox)
See: localStorage, sessionStorage

# 5. Open Console tab
Watch for: [Login], [CacheLoginHelper], etc.
```

## Test Suite 1: Basic Login

### Test 1.1: Login with Remember Me Checked ✓
```
Steps:
1. Go to /login
2. Enter email: test@example.com
3. Enter password: password123
4. CHECK "Remember Me" checkbox ✓
5. Click Login

Expected Results:
✓ Login successful
✓ Redirect to /dashboard
✓ Browser console shows: "[Login] ✓ Authentication successful"
✓ localStorage contains: accessToken, refreshToken
✓ sessionStorage is empty

Verify with Console:
localStorage.getItem('accessToken')  → Should return token
sessionStorage.getItem('accessToken')  → Should return null
```

### Test 1.2: Login without Remember Me ✗
```
Steps:
1. First, click Logout to clear cache
2. Go to /login
3. Enter email: test@example.com
4. Enter password: password123
5. Leave "Remember Me" UNCHECKED ✗
6. Click Login

Expected Results:
✓ Login successful
✓ Redirect to /dashboard
✓ Browser console shows: "[Login] ✓ Authentication successful"
✓ sessionStorage contains: accessToken, refreshToken
✓ localStorage is empty

Verify with Console:
sessionStorage.getItem('accessToken')  → Should return token
localStorage.getItem('accessToken')  → Should return null
```

### Test 1.3: Login with Invalid Credentials
```
Steps:
1. Go to /login
2. Enter email: test@example.com
3. Enter password: wrongpassword
4. Click Login

Expected Results:
✗ Login fails
✓ Error message shown
✓ Redirect NOT happen
✓ User remains on login page
✓ Browser console shows: "[Login] ✗ INVALID PASSWORD"
```

## Test Suite 2: Auto-Login on Same Browser

### Test 2.1: Auto-Login after Browser Restart (Remember Me ✓)
```
Steps:
1. Login with Remember Me CHECKED ✓
2. Close browser COMPLETELY (cmd+q on Mac, Ctrl+Alt+F4 on Windows)
3. Reopen browser
4. Navigate to app homepage or /login
5. Watch browser console

Expected Results:
✓ Login page mounts
✓ Console shows: "[Login] 🔍 Checking for cached authentication..."
✓ Console shows: "[Login] ✓ Found cached auth data"
✓ Console shows: "[Login] ✓ Cached token is valid - auto-logging in"
✓ Auto-redirects to /dashboard (no login form shown!)
✓ User is logged in ✓

Verify with Console:
localStorage.getItem('accessToken')  → Should still have token
```

### Test 2.2: No Auto-Login after Browser Restart (No Remember Me ✗)
```
Steps:
1. First logout to clear cache
2. Login WITHOUT Remember Me UNCHECKED ✗
3. Close browser COMPLETELY
4. Reopen browser
5. Navigate to /login
6. Watch browser console

Expected Results:
✓ Login page shows login form
✓ Console shows: "[Login] 🔍 Checking for cached authentication..."
✓ Console shows: "[Login] ℹ No cached auth found"
✓ No auto-login happens
✓ User must enter credentials again

Verify with Console:
localStorage.getItem('accessToken')  → Should be null
sessionStorage.getItem('accessToken')  → Should be null
```

### Test 2.3: Auto-Login with Expired Token
```
Steps:
1. Login with Remember Me ✓
2. Manually edit localStorage token to make it invalid:
   Open Console: localStorage.setItem('accessToken', 'invalid_token')
3. Close browser
4. Reopen browser and go to /login
5. Watch browser console

Expected Results:
✓ Console shows: "[Login] ✓ Found cached auth data"
✓ Console shows: "[Login] ✗ Cached token is invalid"
✓ Cache is cleared
✓ Shows login form
✓ User must login again

Verify with Console:
localStorage.getItem('accessToken')  → Should be null (cleared)
```

## Test Suite 3: Different Browser Behavior

### Test 3.1: Login on Browser A
```
Steps:
1. Open Chrome
2. Login with Remember Me ✓
3. Verify localStorage has tokens

Expected Results:
✓ Chrome localStorage has tokens
✓ Chrome sessionStorage is empty or has session tokens
```

### Test 3.2: Open Browser B (Different Browser)
```
Steps:
1. Open Firefox (different from Chrome)
2. Go to /login
3. Watch browser console

Expected Results:
✓ Firefox localStorage is EMPTY (different browser)
✓ Firefox sessionStorage is EMPTY
✓ Console shows: "[Login] ✗ No cached auth found"
✓ Shows login form
✓ Must enter credentials again

Verify:
Firefox localStorage.getItem('accessToken')  → Should be null
Chrome localStorage.getItem('accessToken')  → Still has token!
```

### Test 3.3: Both Browsers Stay Logged In
```
Steps:
1. Login on Firefox
2. Go to Chrome
3. Both should be logged in

Expected Results:
✓ Chrome dashboard works (has its own token)
✓ Firefox dashboard works (has its own token)
✓ Logout on Chrome doesn't affect Firefox
✓ Chrome cache independent from Firefox cache
```

## Test Suite 4: Session Timeout (DISABLED)

### Test 4.1: 30 Minutes of Inactivity (Should NOT logout)
```
Steps:
1. Login
2. Leave browser idle for 30 minutes (do nothing)
3. Come back and click something on page

Expected Results:
✓ Page still works
✓ User is still logged in ✓
✓ NO session warning dialog appears
✓ NO auto-logout happens
✓ Console should NOT show "[IdleTimer] Session timeout"

Monitor:
- Don't see any warning dialogs
- Don't see auto-redirect to /login
- Console doesn't show logout messages
```

### Test 4.2: 1 Hour of Inactivity (Should NOT logout)
```
Steps:
1. Login
2. Leave browser completely untouched for 1 hour
3. Come back and click something

Expected Results:
✓ Everything still works
✓ User still logged in ✓
✓ No interruptions
✓ No warning dialogs
```

### Test 4.3: Verify Warning Dialog is Gone
```
Steps:
1. Open Developer Tools
2. Search DOM for "SessionExpiringDialog"
3. Check if component renders

Expected Results:
✗ SessionExpiringDialog should NOT be rendered
✗ No "Your session expires in 5 minutes" message
✗ No countdown timer
```

## Test Suite 5: Logout Functionality

### Test 5.1: Logout Clears Cache (Remember Me ✓)
```
Steps:
1. Login with Remember Me ✓
2. Verify tokens in localStorage
3. Click Logout button
4. Verify redirected to /login

Expected Results:
✓ Redirect to /login page
✓ Browser console shows: "[CacheLoginHelper] Clearing all cached auth data"
✓ localStorage is empty
✓ sessionStorage is empty

Verify with Console:
localStorage.getItem('accessToken')  → Should be null
localStorage.getItem('refreshToken')  → Should be null
```

### Test 5.2: Logout Stays After Browser Restart
```
Steps:
1. Logout (previous test)
2. Close browser
3. Reopen browser
4. Go to /login

Expected Results:
✓ Shows login form (cache was cleared)
✓ NOT auto-logged in
✓ Must enter credentials again
```

### Test 5.3: Logout from Different Components
```
Test from Header component:
1. Login
2. Click user avatar menu
3. Click "Logout"

Test from Location Header:
1. Login
2. Go to location page
3. Click user avatar
4. Click "Logout"

Test from Mobile Header:
1. Login on mobile device
2. Click user avatar
3. Click "Logout"

Expected Results (all):
✓ All logout buttons work
✓ All clear cache properly
✓ All redirect to /login
```

## Test Suite 6: Edge Cases

### Test 6.1: Network Error During Login
```
Steps:
1. Disconnect internet
2. Try to login
3. Reconnect internet

Expected Results:
✓ Error message shown
✓ No tokens stored
✓ Cache remains empty
✓ Can retry after reconnecting
```

### Test 6.2: Invalid JSON Response
```
Steps:
1. (Server misconfiguration scenario)
2. Try to login

Expected Results:
✓ Error message: "Server sent unexpected response"
✓ No auto-redirect
✓ User stays on login page
```

### Test 6.3: Manually Delete Storage During Session
```
Steps:
1. Login and open dashboard
2. Open Console: localStorage.clear()
3. Try to refresh page or navigate

Expected Results:
✓ User gets logged out (token deleted)
✓ Redirected to login page
✓ Must login again
```

### Test 6.4: Token Refresh Automatic
```
Steps:
1. Login
2. Wait ~9 minutes (just before token expires)
3. Make any API call (navigate between pages)

Expected Results:
✓ Should see in Network tab: POST /api/auth/refresh-token
✓ Old token replaced with new token
✓ User doesn't notice anything
✓ Original request retried and succeeds
```

## Test Suite 7: Console Logging

### Test 7.1: Check Console Messages
```
Open browser console and watch for these messages:

On Login Page Mount:
✓ "[Login] 🔍 Checking for cached authentication..."

On Auto-Login:
✓ "[Login] ✓ Found cached auth data"
✓ "[Login] ✓ Cached token is valid - auto-logging in"

On Manual Login:
✓ "[Login] ✓ Authentication successful"
✓ "[Login] ✓ Tokens cached persistently (Remember Me checked)"
✓ "[Login] ✓ Tokens stored in session only (Remember Me NOT checked)"

On Logout:
✓ "[Header] Logging out user and clearing cache..."
✓ "[CacheLoginHelper] Clearing all cached auth data"
```

## Test Suite 8: Mobile Testing

### Test 8.1: Mobile Browser Login & Cache
```
Steps (on mobile):
1. Visit app
2. Login with Remember Me ✓
3. Close app completely
4. Reopen app

Expected Results:
✓ Auto-login works on mobile
✓ Cache works in mobile browser
✓ All UI responsive
```

### Test 8.2: Mobile Logout
```
Steps (on mobile):
1. Login
2. Click user avatar menu
3. Click Logout

Expected Results:
✓ Logout works on mobile
✓ Cache cleared
✓ Must re-login
```

## Performance Tests

### Test 9.1: Auto-Login Speed
```
Measure time from:
- Browser opens app
- To dashboard fully loads

Expected Results:
✓ Should be < 2 seconds (fast!)
✓ Single API call: /api/profile verification
✓ No multiple login attempts
```

### Test 9.2: Token Refresh Speed
```
Measure time for automatic token refresh:
- Expected: < 500ms
- Transparent to user
- Original request retried immediately
```

## Security Tests

### Test 10.1: Tokens Not in URL
```
Steps:
1. Login
2. Check browser URL bar
3. Check browser history

Expected Results:
✗ Tokens should NOT appear in URL
✓ Only appear in browser storage
```

### Test 10.2: Tokens in localStorage (Same Domain)
```
Steps:
1. Login
2. Open Console: localStorage.getItem('accessToken')
3. Try to access localStorage from different domain

Expected Results:
✓ Can see token on correct domain
✗ Cannot access from different domain (CORS protects)
✓ Security is maintained
```

## Browser Compatibility Tests

### Test 11.1: Chrome
```
✓ Login
✓ Cache works
✓ Auto-login works
✓ No console errors
✓ All features work
```

### Test 11.2: Firefox
```
✓ Login
✓ Cache works
✓ Auto-login works
✓ No console errors
✓ All features work
```

### Test 11.3: Safari
```
✓ Login
✓ Cache works
✓ Auto-login works
✓ No console errors
✓ All features work
```

### Test 11.4: Edge
```
✓ Login
✓ Cache works
✓ Auto-login works
✓ No console errors
✓ All features work
```

## Final Checklist Before Production

- [ ] All 11 test suites completed
- [ ] No console errors
- [ ] No console warnings
- [ ] localStorage/sessionStorage works correctly
- [ ] Cache detection works
- [ ] Auto-login works
- [ ] No session timeout warnings appear
- [ ] Logout clears all cache
- [ ] Different browsers isolated
- [ ] Mobile works
- [ ] All logout buttons work
- [ ] Token refresh automatic
- [ ] Network errors handled
- [ ] No tokens in URLs
- [ ] All browser compatibility tested
- [ ] User feedback positive
- [ ] Ready for production ✓

## Rollback Plan

If critical issues found:
1. Stop deployment
2. Revert code changes
3. Clear browser caches
4. Re-enable idle timer
5. Investigate issue
6. Test fix thoroughly
7. Redeploy

Good luck with testing! 🚀
