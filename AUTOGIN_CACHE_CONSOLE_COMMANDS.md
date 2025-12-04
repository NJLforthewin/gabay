# Auto-Login Cache - Developer Console Commands

## 🚀 Quick Test Commands

### **After First Login (Before Closing Browser)**

```javascript
// Check what's stored
console.log('=== STORAGE CHECK ===');
console.log('localStorage.accessToken:', localStorage.getItem('accessToken') ? 'EXISTS' : 'EMPTY');
console.log('localStorage.refreshToken:', localStorage.getItem('refreshToken') ? 'EXISTS' : 'EMPTY');
console.log('sessionStorage.accessToken:', sessionStorage.getItem('accessToken') ? 'EXISTS' : 'EMPTY');
console.log('sessionStorage.refreshToken:', sessionStorage.getItem('refreshToken') ? 'EXISTS' : 'EMPTY');

// Test the cache helper functions
console.log('\n=== TESTING CACHE HELPER ===');
import { getCachedAuth, getCurrentStorageType } from './src/utils/cacheLoginHelper';

const cached = getCachedAuth();
console.log('getCachedAuth() result:', cached);
console.log('getCurrentStorageType():', getCurrentStorageType());

// Show token details
if (cached?.accessToken) {
  console.log('Token preview:', cached.accessToken.substring(0, 50) + '...');
  console.log('Token expires at (JWT payload):', 
    JSON.parse(atob(cached.accessToken.split('.')[1])).exp
  );
}
```

---

### **After Closing & Reopening Browser**

```javascript
// Should find cached tokens
console.log('=== CACHE CHECK ON PAGE RELOAD ===');
console.log('localStorage.accessToken:', localStorage.getItem('accessToken') ? 'EXISTS' : 'EMPTY');
console.log('localStorage.refreshToken:', localStorage.getItem('refreshToken') ? 'EXISTS' : 'EMPTY');

// Test verification
console.log('\n=== TESTING VERIFICATION ===');
import { getCachedAuth, verifyCachedToken } from './src/utils/cacheLoginHelper';

const cached = getCachedAuth();
if (cached) {
  const isValid = await verifyCachedToken(cached.accessToken);
  console.log('Token is valid:', isValid);
} else {
  console.log('No cached auth found!');
}
```

---

### **Check Backend Response**

```javascript
// Directly test the API endpoint
console.log('=== BACKEND VERIFICATION ===');
const token = localStorage.getItem('accessToken');
const backendUrl = 'http://localhost:5000';

const response = await fetch(`${backendUrl}/api/profile`, {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});

console.log('Status:', response.status);
console.log('OK?', response.ok);

if (response.ok) {
  const data = await response.json();
  console.log('Profile data:', data);
} else {
  const error = await response.text();
  console.log('Error:', error);
}
```

---

### **Test Cache Clearing**

```javascript
// Simulate logout (clear cache)
console.log('=== CLEARING CACHE ===');
import { clearCachedAuth } from './src/utils/cacheLoginHelper';
clearCachedAuth();

console.log('After clear:');
console.log('localStorage.accessToken:', localStorage.getItem('accessToken'));
console.log('sessionStorage.accessToken:', sessionStorage.getItem('accessToken'));
```

---

### **Simulate Different Browser Session**

```javascript
// Test getFingerprint and session detection
console.log('=== BROWSER FINGERPRINT ===');
import { getBrowserFingerprint, isNewBrowserSession } from './src/utils/cacheLoginHelper';

console.log('Current fingerprint:', getBrowserFingerprint());
console.log('Is new session:', isNewBrowserSession());

// Check what's stored in sessionStorage
console.log('Stored fingerprint:', sessionStorage.getItem('browserFingerprint'));
```

---

## 📊 Expected Console Output

### **Scenario 1: First Login with Remember Me Checked**

```
[Login] 🔍 Checking for cached authentication...
[Login] localStorage accessToken: false
[Login] sessionStorage accessToken: false
[Login] ℹ No cached auth found - showing login form

(User enters credentials and clicks Login)

[Login] ✓ Authentication successful
[Login] ✓ Tokens cached persistently (Remember Me checked)
```

### **Scenario 2: After Browser Restart**

```
[Login] 🔍 Checking for cached authentication...
[Login] localStorage accessToken: true
[Login] sessionStorage accessToken: false
[Login] ✓ Found cached auth data
[Login] Cached token (first 20 chars): eyJhbGciOiJIUzI1Ni...
[CacheLoginHelper] 🔐 Verifying cached token with backend: http://localhost:5000
[CacheLoginHelper] Token verification response status: 200
[CacheLoginHelper] ✓ Cached token verified - still valid
[Login] ✓ Cached token is valid - auto-logging in
```

### **Scenario 3: Invalid/Expired Token**

```
[CacheLoginHelper] 🔐 Verifying cached token with backend: http://localhost:5000
[CacheLoginHelper] Token verification response status: 401
[CacheLoginHelper] ✗ Cached token invalid/expired (401 Unauthorized)
[Login] ✗ Cached token is invalid or expired
(Shows login form)
```

---

## 🎯 Key Things to Check

### Quick Health Check
Run this after first login:
```javascript
// Should all be true
[
  !!localStorage.getItem('accessToken'),
  !!localStorage.getItem('refreshToken'),
  !sessionStorage.getItem('accessToken'),  // Should be false (not in session)
  !sessionStorage.getItem('refreshToken')   // Should be false (not in session)
].every(x => x === true)  // Should return: true
```

### After Browser Restart
```javascript
// Tokens should STILL be in localStorage
[
  !!localStorage.getItem('accessToken'),
  !!localStorage.getItem('refreshToken')
].every(x => x === true)  // Should return: true
```

### After Logout
```javascript
// All should be empty
[
  localStorage.getItem('accessToken'),
  localStorage.getItem('refreshToken'),
  sessionStorage.getItem('accessToken'),
  sessionStorage.getItem('refreshToken')
].every(x => x === null)  // Should return: true
```

---

## 🔧 Debug Token Details

```javascript
// Decode JWT to see contents
function decodeJWT(token) {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  
  const payload = JSON.parse(atob(parts[1]));
  console.log('Token payload:', payload);
  console.log('Expires:', new Date(payload.exp * 1000));
  console.log('Issued at:', new Date(payload.iat * 1000));
  return payload;
}

const token = localStorage.getItem('accessToken');
if (token) {
  decodeJWT(token);
}
```

---

## 📝 Full Debug Session (Copy & Paste)

```javascript
console.clear();
console.log('=== AUTO-LOGIN CACHE HEALTH CHECK ===\n');

// Import helpers
import { 
  getCachedAuth, 
  getCurrentStorageType, 
  verifyCachedToken,
  clearCachedAuth 
} from './src/utils/cacheLoginHelper';

// Check storage
console.log('1. STORAGE CHECK:');
console.log('   localStorage.accessToken:', localStorage.getItem('accessToken') ? '✓ EXISTS' : '✗ EMPTY');
console.log('   localStorage.refreshToken:', localStorage.getItem('refreshToken') ? '✓ EXISTS' : '✗ EMPTY');
console.log('   sessionStorage.accessToken:', sessionStorage.getItem('accessToken') ? '✓ EXISTS' : '✗ EMPTY');

// Check cache helper
console.log('\n2. CACHE HELPER:');
const cached = getCachedAuth();
console.log('   getCachedAuth():', cached ? '✓ FOUND' : '✗ NOT FOUND');
console.log('   Storage type:', getCurrentStorageType());

// Test token verification
if (cached?.accessToken) {
  console.log('\n3. TOKEN VERIFICATION:');
  const isValid = await verifyCachedToken(cached.accessToken);
  console.log('   Token valid:', isValid ? '✓ YES' : '✗ NO');
}

console.log('\n=== END HEALTH CHECK ===');
```

---

## 🚨 Troubleshooting Commands

### If tokens are not being saved:
```javascript
// Check if localStorage is available
console.log('localStorage available:', typeof localStorage !== 'undefined');
console.log('localStorage.setItem works:', (() => {
  try {
    localStorage.setItem('__test__', 'test');
    localStorage.removeItem('__test__');
    return '✓ YES';
  } catch (e) {
    return '✗ NO: ' + e.message;
  }
})());
```

### If token verification fails:
```javascript
// Test backend connectivity
const backendUrl = 'http://localhost:5000';
try {
  const response = await fetch(`${backendUrl}/api/profile`, {
    method: 'OPTIONS'
  });
  console.log('Backend reachable:', response.ok ? '✓ YES' : '✗ NO');
  console.log('Status:', response.status);
} catch (e) {
  console.log('Backend error:', e.message);
}
```

### Check all stored data:
```javascript
console.log('=== ALL STORED DATA ===');
console.log('localStorage:', {
  accessToken: localStorage.getItem('accessToken')?.substring(0, 20) + '...',
  refreshToken: localStorage.getItem('refreshToken')?.substring(0, 20) + '...',
  userId: localStorage.getItem('userId'),
  deviceSerial: localStorage.getItem('deviceSerial'),
  deviceId: localStorage.getItem('deviceId'),
  serialNumber: localStorage.getItem('serialNumber')
});

console.log('sessionStorage:', {
  accessToken: sessionStorage.getItem('accessToken')?.substring(0, 20) + '...',
  refreshToken: sessionStorage.getItem('refreshToken')?.substring(0, 20) + '...',
  userId: sessionStorage.getItem('userId'),
  deviceSerial: sessionStorage.getItem('deviceSerial'),
  deviceId: sessionStorage.getItem('deviceId'),
  serialNumber: sessionStorage.getItem('serialNumber')
});
```

