# Profile API Credentials Logging - Visual Flow Diagram

## Complete User Journey with NEW Logging

### User Action: Click Profile in Header Dropdown

```
┌─────────────────────────────────────────────────────────────────────────┐
│ FRONTEND: User clicks Profile icon in header dropdown                    │
└──────────────────────────┬──────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ Header.tsx                                                               │
│ • handleMenuClick(event) → sets anchorEl                                 │
│ • User sees dropdown menu with Profile option                            │
│ • Clicks "Profile"                                                       │
│ • handleNavigate('/profile') is called                                   │
│ • setProfileDialogOpen(true) → triggers ProfileDialog                    │
└──────────────────────────┬──────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ ProfileDialog.tsx / AccountThreePanelLayout.tsx                          │
│ • Component mounts                                                       │
│ • useEffect calls: fetchWithAuth('/api/profile')                         │
└──────────────────────────┬──────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ FRONTEND: fetchWithAuth.ts                                               │
│                                                                          │
│ ✓ Get token from sessionStorage/localStorage                            │
│   token = sessionStorage.getItem('accessToken')  // May be EMPTY!       │
│                                                                          │
│ ✓ Add Authorization header:                                              │
│   headers["Authorization"] = "Bearer " + token  // May be empty         │
│                                                                          │
│ ✓ Make HTTP request to: GET /api/profile                                │
│   with headers: {Authorization: "Bearer <token>"}                        │
└──────────────────────────┬──────────────────────────────────────────────┘
                           │
          ┌────────────────┴────────────────┐
          │                                 │
          ▼                                 ▼
    ┌──────────────┐              ┌──────────────────┐
    │ Case 1:      │              │ Case 2:          │
    │ Token EMPTY  │              │ Token PRESENT    │
    │ (First call) │              │ (Second call)    │
    └──────────────┘              └──────────────────┘
          │                                 │
          ▼                                 ▼
  ┌─────────────────────┐        ┌──────────────────────────┐
  │ BACKEND LOGS:       │        │ BACKEND LOGS:            │
  │ [AUTH-MIDDLEWARE]   │        │ [AUTH-MIDDLEWARE] ✓      │
  │ ❌ NO TOKEN         │        │ TOKEN VALID              │
  │ GET /api/profile    │        │ GET /api/profile         │
  │ IP: 192.168.x.x    │        │ UserId: 123              │
  │                     │        │ Email: user@example.com  │
  │ ↓                   │        │ IP: 192.168.x.x         │
  │ Returns 401         │        │                          │
  └─────────────────────┘        │ ↓                        │
          │                      │ CONTINUES TO:            │
          │                      │ [PROFILE-API] 🔍         │
          │                      │ GET PROFILE              │
          │                      │ UserId: 123              │
          │                      │ Email: user@example.com  │
          │                      │                          │
          │                      │ (Database lookup...)     │
          │                      │                          │
          │                      │ [PROFILE-API] ✓          │
          │                      │ SUCCESS                  │
          │                      │ UserId: 123              │
          │                      │ Email: user@example.com  │
          │                      │ Name: John Doe           │
          │                      │ Serial: SN12345          │
          │                      │                          │
          │                      │ ↓                        │
          │                      │ Returns 200 + data       │
          │                      └──────────────────────────┘
          │                                 │
          ▼                                 ▼
    ┌──────────────────┐           ┌──────────────────┐
    │ FRONTEND:        │           │ FRONTEND:        │
    │ Response 401     │           │ Response 200     │
    │ (error)          │           │ (success)        │
    └──────────────────┘           └──────────────────┘
          │                                 │
          ▼                                 ▼
  ┌──────────────────────────────┐  ┌──────────────────────────────┐
  │ Console log:                  │  │ Console log:                  │
  │ [fetchWithAuth] 🔄            │  │ [fetchWithAuth]               │
  │ TOKEN REFRESH ATTEMPT         │  │ No retry needed               │
  │ Status: 401                   │  │ Profile loaded successfully   │
  │ Endpoint: /api/profile        │  │                               │
  │                               │  │ Profile Dialog renders        │
  │ ↓                             │  │ User sees their info          │
  │ Calls: /api/auth/refresh-token│  │                               │
  │                               │  └──────────────────────────────┘
  │ Gets new accessToken          │
  │ Stores in sessionStorage      │
  │                               │
  │ [fetchWithAuth] ✓             │
  │ TOKEN REFRESHED               │
  │ New token will expire in 10m  │
  │                               │
  │ [fetchWithAuth] 🔄            │
  │ RETRYING REQUEST              │
  │ Endpoint: /api/profile        │
  │                               │
  │ ↓                             │
  │ Retry with new token          │
  │                               │
  │ [fetchWithAuth] ✓             │
  │ RETRY SUCCESS                 │
  │ Status: 200                   │
  │                               │
  │ Profile Dialog renders        │
  │ User sees their info          │
  └──────────────────────────────┘
```

---

## Backend Logs in Render Console

### What You'll See BEFORE (No Logging):
```
2025-12-02T08:19:23.950Z POST /api/auth/login 200 716.937 ms
2025-12-02T08:19:24.070Z GET /api/profile 401 0.710 ms
2025-12-02T08:19:24.770Z GET /api/profile 200 299.418 ms
```

**Problems:** 
- ❌ Why did first request fail?
- ❌ What user made the request?
- ❌ Did the profile load successfully?

---

### What You'll See AFTER (With Logging):
```
2025-12-02T08:19:23.950Z POST /api/auth/login 200 716.937 ms
[LOGIN] 🔐 LOGIN ATTEMPT | Email: user@example.com | IP: 192.168.100.50
[LOGIN] ✓ SUCCESS | UserId: 123 | Email: user@example.com | Device: SN12345 | Token expires in 10m

2025-12-02T08:19:24.070Z GET /api/profile 401 0.710 ms
[AUTH-MIDDLEWARE] ❌ NO TOKEN | GET /api/profile | IP: 192.168.100.50

2025-12-02T08:19:24.770Z GET /api/profile 200 299.418 ms
[AUTH-MIDDLEWARE] ✓ TOKEN VALID | GET /api/profile | UserId: 123 | Email: user@example.com | IP: 192.168.100.50
[PROFILE-API] 🔍 GET PROFILE | UserId: 123 | Email: user@example.com | Starting database lookup...
[PROFILE-API] ✓ SUCCESS | UserId: 123 | Email: user@example.com | Name: John Doe | Serial: SN12345
```

**Insights:**
- ✅ First request failed because NO TOKEN was in Authorization header (expected)
- ✅ User authenticated: UserId 123 (user@example.com)
- ✅ Login successful at 08:19:23.950
- ✅ Profile fetched successfully 
- ✅ Device serial linked: SN12345
- ✅ All from IP 192.168.100.50

---

## Frontend Browser Console Logs

### What You'll See in DevTools:
```
[fetchWithAuth] 🔄 TOKEN REFRESH ATTEMPT | Status: 401 | Endpoint: /api/profile
[fetchWithAuth] ✓ TOKEN REFRESHED | New token will expire in 10m
[fetchWithAuth] 🔄 RETRYING REQUEST | Endpoint: /api/profile
[fetchWithAuth] ✓ RETRY SUCCESS | Status: 200
```

---

## Complete Data Flow Sequence

### Step 1: User Logs In
```
User enters email + password
    ↓
Frontend: POST /api/auth/login
    ↓
Backend logs: [LOGIN] 🔐 LOGIN ATTEMPT | Email: user@example.com
Backend validates credentials
    ↓
Backend logs: [LOGIN] ✓ SUCCESS | UserId: 123 | Email: user@example.com
Frontend receives: { token, refreshToken, userId: 123 }
    ↓
Frontend stores in sessionStorage:
  - accessToken = "eyJhb..."
  - refreshToken = "abc123xyz..."
```

### Step 2: User Clicks Profile in Dropdown (May Have Race Condition)
```
User clicks Profile icon
    ↓
Frontend calls: fetchWithAuth('/api/profile')
    ↓
fetchWithAuth checks sessionStorage for token
    ↓
    ├─ If token NOT ready (race condition):
    │   Token = null/undefined
    │   Request: GET /api/profile with NO Authorization header
    │       ↓
    │   Backend logs: [AUTH-MIDDLEWARE] ❌ NO TOKEN
    │   Returns: 401 Unauthorized
    │       ↓
    │   Frontend catches 401 → triggers token refresh
    │
    └─ If token IS ready:
        Token = "eyJhb..."
        Request: GET /api/profile with Authorization: Bearer eyJhb...
            ↓
        Backend logs: [AUTH-MIDDLEWARE] ✓ TOKEN VALID | UserId: 123 | Email: user@example.com
        Returns: 200 OK + profile data
```

### Step 3: Token Refresh (if needed)
```
Frontend: POST /api/auth/refresh-token with refreshToken
    ↓
Backend validates refreshToken
    ↓
Backend returns: { token: "new_eyJhb...", refreshToken: "new_abc123xyz..." }
    ↓
Frontend console: [fetchWithAuth] ✓ TOKEN REFRESHED
    ↓
Frontend stores new tokens
    ↓
Frontend retries: GET /api/profile with NEW token
    ↓
Backend logs: [AUTH-MIDDLEWARE] ✓ TOKEN VALID | UserId: 123
Backend logs: [PROFILE-API] ✓ SUCCESS | UserId: 123
    ↓
Frontend console: [fetchWithAuth] ✓ RETRY SUCCESS
    ↓
Profile dialog opens and displays user data
```

---

## Troubleshooting Guide

### Symptom: No logs appearing
**Solution:** 
- Check Render logs are streaming
- Ensure code is deployed (git push)
- Check console output is enabled

---

### Symptom: Seeing `[AUTH-MIDDLEWARE] ❌ NO TOKEN` repeatedly
**Possible causes:**
1. Token not storing properly → Check sessionStorage/localStorage
2. Token expiring too quickly → Check JWT_SECRET
3. Race condition on login → Add delay before profile call

**Fix:** 
```typescript
// Add small delay to ensure storage completes
setTimeout(() => {
  fetchWithAuth('/api/profile');
}, 100);
```

---

### Symptom: Seeing `[AUTH-MIDDLEWARE] ❌ TOKEN INVALID`
**Possible causes:**
1. JWT_SECRET changed → Token signature invalid
2. Token format corrupted → Bearer prefix issue
3. Token from different server → Signature mismatch

**Fix:**
- Check JWT_SECRET env var matches backend
- Check Authorization header has "Bearer " prefix
- Clear sessionStorage and re-login

---

### Symptom: Success logs but profile not loading
**Check:**
1. Look for `[PROFILE-API] ❌ DATABASE ERROR` → Database issue
2. Look for `[PROFILE-API] ❌ USER NOT FOUND` → User deleted
3. Check device serial retrieval

---

## Summary

| What | Before | After |
|------|--------|-------|
| **Visibility** | 🔒 Blind | 🔓 Full transparency |
| **Can identify users** | ❌ NO | ✅ YES - UserId + Email |
| **Can debug failures** | ❌ HARD | ✅ EASY - Full error trace |
| **Can audit access** | ❌ NO | ✅ YES - Complete trail |
| **Token flow visible** | ❌ NO | ✅ YES - Refresh logged |
| **Performance insights** | ❌ NO | ✅ YES - See retry pattern |

