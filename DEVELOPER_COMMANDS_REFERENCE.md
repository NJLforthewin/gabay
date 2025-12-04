# Developer Quick Commands

## Building & Testing

```bash
# Build the frontend
cd frontend
npm run build

# Start development server
npm start

# Run tests
npm test

# Clear node modules and rebuild
rm -rf node_modules package-lock.json
npm install
npm run build
```

## Browser Testing Commands

### Clear Browser Cache (Chrome DevTools Console)
```javascript
// Clear localStorage
localStorage.clear()

// Clear sessionStorage
sessionStorage.clear()

// Check what's stored
console.log('localStorage:', localStorage)
console.log('sessionStorage:', sessionStorage)

// Get specific token
localStorage.getItem('accessToken')
sessionStorage.getItem('accessToken')

// Set token manually (for testing)
localStorage.setItem('accessToken', 'test_token_123')

// Delete specific item
localStorage.removeItem('accessToken')
```

## Debugging Commands

### Watch for Login Cache Messages
```javascript
// Filter console for login cache messages
// In DevTools Console, type:

// Watch for all cache messages
console.clear()
// Reload page and watch for these prefixes:
// [Login]
// [CacheLoginHelper]
// [fetchWithAuth]
// [IdleTimer]
```

### Check Current Storage Status
```javascript
// Check what's in storage
const auth = {
  localStorage: localStorage.getItem('accessToken') ? 'Has token' : 'Empty',
  sessionStorage: sessionStorage.getItem('accessToken') ? 'Has token' : 'Empty'
}
console.table(auth)

// Check all keys
console.log('localStorage keys:', Object.keys(localStorage))
console.log('sessionStorage keys:', Object.keys(sessionStorage))
```

### Import Cache Helper in Console
```javascript
// Import the cache helper to test
import { getCachedAuth, clearCachedAuth } from './src/utils/cacheLoginHelper.js'

// Get cached auth
getCachedAuth()

// Clear cache
clearCachedAuth()

// Check storage type
import { getCurrentStorageType } from './src/utils/cacheLoginHelper.js'
getCurrentStorageType()
```

## File Management Commands

### View Modified Files
```bash
# See what files were changed
git status

# See changes in specific file
git diff frontend/src/pages/Login.tsx

# View entire modified file
cat frontend/src/pages/Login.tsx
```

### Search for Cache References
```bash
# Find all cache-related code
grep -r "cacheLoginHelper" frontend/src

# Find all localStorage references
grep -r "localStorage" frontend/src

# Find all sessionStorage references
grep -r "sessionStorage" frontend/src

# Find logout implementations
grep -r "handleLogout" frontend/src

# Find Remember Me references
grep -r "rememberMe" frontend/src
```

## Network Inspection (DevTools Network Tab)

```
Watch for these endpoints:

1. POST /api/auth/login
   - Initial login request
   - Returns: accessToken, refreshToken

2. GET /api/profile
   - Token verification for auto-login
   - Returns: 200 if valid, 401 if invalid

3. POST /api/auth/refresh-token
   - Automatic token refresh (< 500ms)
   - Returns: new accessToken, new refreshToken

4. POST /api/auth/logout
   - Optional backend logout notification
   - Clears refresh token from server
```

## Database/Backend Checks

```bash
# Check if backend is running
curl http://localhost:5000/api/status

# Test login endpoint
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Test profile endpoint (requires valid token)
curl -X GET http://localhost:5000/api/profile \
  -H "Authorization: Bearer <YOUR_TOKEN_HERE>"

# Check Redis (for refresh tokens)
redis-cli KEYS "*refresh*"
redis-cli TTL "refresh:xxxxx"
```

## Environment Variables

### Frontend (.env)
```
REACT_APP_BACKEND_URL=http://localhost:5000
REACT_APP_AVATAR_API_URL=https://ui-avatars.com/api
REACT_APP_ENVIRONMENT=development
```

### Backend (.env)
```
JWT_SECRET=your_secret_key
REDIS_URL=redis://localhost:6379
DATABASE_URL=your_db_connection
NODE_ENV=development
```

## Testing Specific Scenarios

### Test Auto-Login Flow
```javascript
// 1. Simulate login with Remember Me
localStorage.setItem('accessToken', 'test_token_123')
localStorage.setItem('refreshToken', 'refresh_token_456')
localStorage.setItem('userId', '789')

// 2. Reload page
location.reload()

// 3. Watch console for auto-login messages
// [Login] ✓ Found cached auth data
// [Login] ✓ Cached token is valid - auto-logging in
```

### Test Token Expiration
```javascript
// 1. Set invalid token
localStorage.setItem('accessToken', 'invalid_token_xxx')

// 2. Navigate to protected page
// Should see: [CacheLoginHelper] ✗ Cached token is invalid

// 3. Cache should be cleared
console.log(localStorage.getItem('accessToken')) // null
```

### Test Different Browser Scenario
```bash
# Terminal 1 - Chrome test
open -a "Google Chrome" http://localhost:3000

# Terminal 2 - Firefox test (different process)
open -a Firefox http://localhost:3000

# Each browser has separate localStorage/sessionStorage
```

## Performance Monitoring

### Check Page Load Time
```javascript
// In console
performance.now()  // Current time in ms

// Mark points
performance.mark('login-start')
// ... do something ...
performance.mark('login-end')
performance.measure('login-duration', 'login-start', 'login-end')

// View measurements
performance.getEntriesByType('measure')
```

### Monitor API Response Times
```javascript
// In DevTools Network tab
// Look at response times
// Expected:
// - Login: 200-500ms
// - Profile verification: 100-300ms
// - Token refresh: 100-300ms
```

## Deployment Commands

```bash
# Build for production
npm run build

# Generate source maps for debugging (optional)
npm run build:sourcemap

# Bundle analysis (if available)
npm run build:analyze

# Deploy to production server
npm run deploy

# Or manual deployment
scp -r frontend/build/* user@server:/var/www/app
```

## Cleanup & Maintenance

```bash
# Remove old cache
rm -rf node_modules
rm -rf .cache
rm -rf dist
rm -rf build

# Reinstall dependencies
npm install

# Verify no console errors
npm run lint

# Check code quality
npm run test -- --coverage
```

## Git Commands for Version Control

```bash
# See all changes
git diff

# Stage changes
git add .

# Commit with message
git commit -m "feat: Implement login caching and remove session timeout"

# Push to repository
git push origin main

# View commit history
git log --oneline -10

# Revert if needed
git revert <commit_hash>
```

## Emergency Debugging

### If Auto-Login Not Working
```javascript
// 1. Check if cache exists
localStorage.getItem('accessToken')  // Should have token

// 2. Check token validity
// Try to decode JWT
const token = localStorage.getItem('accessToken')
const payload = JSON.parse(atob(token.split('.')[1]))
console.log('Token expires:', new Date(payload.exp * 1000))

// 3. Check backend response
// Make direct API call
fetch('http://localhost:5000/api/profile', {
  headers: {'Authorization': 'Bearer ' + token}
}).then(r => r.json()).then(d => console.log(d))

// 4. Clear cache and retry
localStorage.clear()
location.reload()
```

### If Timeout Still Occurring
```javascript
// 1. Verify idle timer is disabled
// In useIdleTimer.ts, should see no timeout logic

// 2. Check IdleTimerProvider
// Session dialog should be commented out

// 3. Check console for idle timer messages
// Should NOT see: "[IdleTimer] Session timeout"

// 4. Force disable in console
localStorage.removeItem('idleTimerEnabled')
location.reload()
```

### If Logout Not Working
```javascript
// 1. Check if clearCachedAuth is called
// Set breakpoint in DevTools

// 2. Manually clear cache
localStorage.clear()
sessionStorage.clear()
location.href = '/login'

// 3. Verify tokens are gone
localStorage.getItem('accessToken')  // Should be null
sessionStorage.getItem('accessToken') // Should be null
```

## Useful Browser Extensions

For debugging:
- React Developer Tools (Chrome/Firefox)
- Redux DevTools (Chrome/Firefox)
- JSON Viewer (Chrome/Firefox)
- Network Inspector (Built-in DevTools)

## Documentation Links

Open in browser:
```
file:///path/to/LOGIN_CACHE_IMPLEMENTATION.md
file:///path/to/TESTING_CHECKLIST.md
file:///path/to/VISUAL_GUIDE_CACHE_LOGIN.md
```

Or view in text editor:
```bash
cat LOGIN_CACHE_IMPLEMENTATION.md
cat TESTING_CHECKLIST.md
cat VISUAL_GUIDE_CACHE_LOGIN.md
```

## Quick Status Check

```bash
# Is backend running?
curl http://localhost:5000/api/status

# Is frontend running?
curl http://localhost:3000

# Is Redis running?
redis-cli ping  # Should return PONG

# Is database connected?
# Check backend logs for connection status
```

Good luck with development! 🚀
