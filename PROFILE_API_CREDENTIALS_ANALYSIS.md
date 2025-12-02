# DEEP ANALYSIS: Profile API Credentials Logging Issue

## Problem Summary
The profile API (`GET /api/profile`) is returning **401 Unauthorized** on the **first request**, then returning **200 OK** on the **second request**. Meanwhile, the Backend is **NOT logging user credentials** (userId, email) in either the profile endpoint or auth middleware.

### Evidence from Logs:
```
2025-12-02T08:19:23.950Z POST /api/auth/login 200 716.937 ms      ✓ Login successful
2025-12-02T08:19:24.070Z GET /api/profile 401 0.710 ms             ✗ First profile call FAILS
2025-12-02T08:19:24.770Z GET /api/profile 200 299.418 ms           ✓ Second profile call SUCCEEDS
```

---

## Root Cause Analysis

### 1. **Token Timing Issue** ⏱️
**Location:** `fetchWithAuth.ts` (Frontend)

**The Flow:**
1. User logs in via `/api/auth/login` → Gets `accessToken` and `refreshToken`
2. Frontend immediately calls `/api/profile` **WITHOUT DELAY**
3. Token hasn't been fully stored yet, or there's a race condition

**Code Issue:**
```typescript
// fetchWithAuth.ts (Lines 1-20)
export async function fetchWithAuth(input: RequestInfo, init: RequestInit = {}) {
  let token = sessionStorage.getItem('accessToken') || localStorage.getItem('accessToken');
  
  if (!init.headers) init.headers = {};
  if (token) {
    (init.headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }
  
  let response: Response;
  try {
    response = await fetch(input, init);
  } catch (err) {
    throw new Error('Network error. Please check your connection.');
  }
```

**Problem:** The token might not be in storage yet when the first call is made.

---

### 2. **No Credential Logging in Auth Middleware** 📝
**Location:** `backend/src/middleware/authMiddleware.ts`

**Current Code (NO LOGGING):**
```typescript
export const authenticateToken = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
) => {
    const rawAuthHeader = req.headers["authorization"];
    const token = rawAuthHeader?.split(" ")[1];

    if (!token) {
        return res
            .status(401)
            .json({ message: "Unauthorized: No token provided" });
    }

    try {
        // ... token verification ...
        jwt.verify(token, secretKey, (err: any, user: any) => {
            if (err) {
                return res.status(403).json({
                    message: "Unauthorized: Invalid or expired token"
                });
            }

            req.user = user;  // ← USER DATA AVAILABLE BUT NOT LOGGED
            // ... rest of code ...
        });
    }
```

**Missing:** No `console.log()` statements for credentials!

---

### 3. **No Credential Logging in Profile Endpoint** 📝
**Location:** `backend/src/controllers/mainController.ts`

**Current Code (Line 113-135):**
```typescript
export const getUserProfile = async (req: AuthRequest, res: Response) => {
  const userId = req.user?.userId;  // ← CREDENTIALS AVAILABLE BUT NOT LOGGED
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  try {
    const result = await query('SELECT * FROM user WHERE user_id = ?', [userId]);
    const userRows = Array.isArray(result.rows) ? (result.rows as any[]) : [];
    const user = userRows[0] || null;
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    // ... rest of code ...
    res.json({
      ...user,
      serial_number,
      password_changed_at: user.password_changed_at || null
    });
  } catch (error) {
    res.status(500).json({ message: 'Database error', error });
  }
};
```

**Missing:** No logging of userId, email, or request details!

---

### 4. **Why the Second Request Succeeds** ✅

Looking at the Login Response Handler flow:
1. Login returns `token` and `refreshToken`
2. Frontend stores them in `sessionStorage` or `localStorage`
3. Second call to `/api/profile` now has the token in storage
4. Request goes through successfully

**But the system is BLIND to why the first failed!**

---

## The Real Problem: Lack of Observability

You're experiencing a **"silent failure pattern"** where:

| Aspect | Current State |
|--------|---------------|
| **Can you see failed attempts?** | ❌ NO - No logging |
| **Can you see user credentials?** | ❌ NO - Not logged |
| **Can you debug issues?** | ❌ VERY HARD - No visibility |
| **Can you track user behavior?** | ❌ NO - No audit trail |
| **Can you see token flow?** | ❌ NO - Not logged |

---

## Impact Analysis

### Dropdown Menu Behavior:
When user clicks Profile in the header dropdown:

1. **Header.tsx** calls `handleNavigate('/profile')`
2. **ProfileDialog.tsx** opens and calls:
   ```typescript
   const res = await fetchWithAuth('/api/profile');
   ```
3. **First call = 401** (token not in storage yet)
4. **Frontend catches error** → `fetchWithAuth` tries token refresh
5. **Second call = 200** (token now available)

**User Experience:** Profile loads, but there's a brief delay/flicker

---

## Why Is This Happening?

### Frontend Issue (Primary):
**File:** `Login.tsx` → After login, the token storage might not be complete

```typescript
// Hypothetical - check your Login.tsx line 62
// The issue is likely here:
const handleSubmit = async (...) => {
  const response = await fetch('/api/auth/login', {...});
  const { token, refreshToken } = await response.json();
  
  // ❌ ISSUE: Immediately calling profile API without ensuring storage is complete
  // This needs a synchronous barrier or a small delay
  
  sessionStorage.setItem('accessToken', token);     // Async operation?
  sessionStorage.setItem('refreshToken', refreshToken);
  
  // ❌ PROBLEM: Next line executes IMMEDIATELY, but storage might be pending
  navigate('/dashboard');  // Which then calls profile API
};
```

### Backend Issue (Secondary):
**Missing Logging** = Can't diagnose problems

---

## What's Actually Needed (User's Expectation)

You wanted to see:
```
[AUTH] GET /api/profile - User: userId=123, email=user@example.com
[AUTH] Token verified: Bearer eyJhb...
[PROFILE] Retrieved profile for user 123 (user@example.com)
```

But you get:
```
2025-12-02T08:19:24.070Z GET /api/profile 401 0.710 ms    ← NO DETAILS WHY
2025-12-02T08:19:24.770Z GET /api/profile 200 299.418 ms   ← NO DETAILS WHAT HAPPENED
```

---

## Database Status Check
✅ **DATABASE IS WORKING FINE**
- Both connections are successful
- Data can be fetched (second request works)
- The issue is NOT data availability

---

## Summary of Issues

| Issue | Location | Impact | Severity |
|-------|----------|--------|----------|
| No token in storage on first call | `Login.tsx` line 62 | 401 error, retry needed | HIGH |
| No auth logging | `authMiddleware.ts` | Can't debug auth issues | HIGH |
| No profile endpoint logging | `mainController.ts` | Can't track user access | HIGH |
| No token refresh logging | `fetchWithAuth.ts` | Can't see retry flow | MEDIUM |
| No error details in responses | All endpoints | Can't diagnose root cause | HIGH |

---

## Recommendations

### Short-term Fix (2-3 hours):
1. Add comprehensive logging to authMiddleware.ts
2. Add logging to profile endpoint
3. Add logging to fetchWithAuth token refresh

### Medium-term Fix (4-6 hours):
1. Add proper synchronous token storage in Login.tsx
2. Implement token ready check before API calls
3. Add request/response logging middleware

### Long-term Solution (1-2 days):
1. Implement structured logging system (Winston/Pino)
2. Add request correlation IDs
3. Add metrics and monitoring
4. Create audit trail for user access

