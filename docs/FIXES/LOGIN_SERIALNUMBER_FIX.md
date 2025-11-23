# Login Serial Number Fix

## Problem
After login, the Profile Device Information modal would sometimes display `device_id` (e.g., "63") instead of `serial_number` (e.g., "GL001"). After a page refresh or two, it would correct itself.

**Root Cause:**
1. During login, the backend returns `deviceSerial` and `deviceId` separately
2. Frontend stores `deviceSerial` in sessionStorage/localStorage
3. When navigating to Profile, the component checks for `profile?.serial_number` first
4. Before the profile API call completes, it falls back to `sessionStorage.getItem('deviceSerial')`
5. After page refresh, the profile API call completes and loads the correct `serial_number` from database

The issue was a **race condition** - the UI rendering happened before the profile fetch completed.

## Solution
Modified the login flow to fetch the complete user profile **immediately after successful authentication**, before navigating to dashboard:

### Changes Made:

**1. Login.tsx** - Updated to fetch profile before navigation
```typescript
// BEFORE: Just stored tokens and navigated
if (rememberMe) {
  localStorage.setItem('accessToken', data.token);
  // ...
}

// AFTER: Fetch profile first to get serial_number
try {
  const profileRes = await fetchWithAuth(`/api/profile`);
  if (profileRes.ok) {
    const profileData = await profileRes.json();
    // Store serial_number with proper key
    if (profileData.serial_number) {
      if (rememberMe) {
        localStorage.setItem('serialNumber', profileData.serial_number);
      } else {
        sessionStorage.setItem('serialNumber', profileData.serial_number);
      }
    }
    setUser(profileData); // Update context
  }
} catch (profileErr) {
  console.error('[LOGIN] Profile fetch before navigation failed:', profileErr);
}
```

**2. ProfileMobile.tsx** - Updated fallback chain
```typescript
// BEFORE
value={profile?.serial_number 
  ?? sessionStorage.getItem('deviceSerial')
  ?? localStorage.getItem('deviceSerial')
  ?? '-'}

// AFTER
value={profile?.serial_number 
  ?? sessionStorage.getItem('serialNumber')      // New: Check for serialNumber first
  ?? localStorage.getItem('serialNumber')        // New: Check localStorage too
  ?? sessionStorage.getItem('deviceSerial')      // Fallback to old key
  ?? localStorage.getItem('deviceSerial')        // Fallback to old key
  ?? '-'}
```

## Storage Keys
| Key | Source | Purpose |
|-----|--------|---------|
| `serialNumber` | `/api/profile` response | Primary source, set during login |
| `deviceSerial` | Login endpoint response | Deprecated, kept for backward compatibility |
| `deviceId` | Login endpoint response | Still used for other lookups |

## Flow After Fix
1. User logs in with email/password
2. Backend returns tokens + `deviceSerial` + `deviceId`
3. **Frontend immediately fetches `/api/profile` with new token**
4. Gets complete user profile including `serial_number` from database
5. Stores `serial_number` in storage with key `serialNumber`
6. Updates UserContext with complete profile
7. **Now when component renders, it has the correct data immediately**
8. No more race condition!

## Testing
✅ Backend compiles successfully  
✅ Frontend builds successfully  

**Manual testing needed:**
1. Log in fresh
2. Navigate to Account → Device Information
3. Should immediately show serial number (e.g., "GL001"), not device_id (e.g., "63")
4. Refresh page - should still show serial number
5. No flickering or device_id display

## Files Modified
- `frontend/src/pages/Login.tsx` - Added profile fetch before navigation
- `frontend/src/pages/ProfileMobile.tsx` - Added serialNumber to fallback chain
