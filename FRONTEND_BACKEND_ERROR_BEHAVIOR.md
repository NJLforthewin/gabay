# Frontend UI Behavior When Backend is Not Running/Loading

**Date:** November 25, 2025  
**Component:** React Frontend Error Handling & Network Status

---

## Summary

When the backend is not running or is not responding, the frontend has multiple fallback behaviors to handle the error gracefully. However, **the current implementation lacks a dedicated "Backend Offline" UI state** - it instead uses generic error messages.

---

## Current Error Handling Flow

### 1. **Initial Load / Dashboard Page**

**What Happens:**
```
User opens app → Frontend tries to fetch /api/dashboard
        ↓
Backend not responding (network error)
        ↓
fetchWithAuth() catches error
        ↓
fetchDashboardData() returns error object
        ↓
Dashboard component shows error message
```

**UI Display:**
- ❌ **Header Card:** Shows "Name pending" & "-" for impairment level
- ❌ **Dashboard Cards:** Remain empty or show loading spinners
- ✅ **Error Alert:** Red/warning message displayed:
  ```
  "Unable to load dashboard. Please check your connection and try again."
  ```

**Code Location:**
```tsx
// gabaylakad-app/frontend/src/pages/Dashboard.tsx (lines 68-87)
const fetchData = React.useCallback(() => {
  setLoadingError(null);
  fetchDashboardData()
    .then((result: any) => {
      if (!result) {
        setLoadingError('Received empty response from API');
      } else if (result?.error) {
        setLoadingError(result.error || 'Unable to load dashboard. Please try again.');
      } else {
        setData(result);
      }
    })
    .catch((err: any) => {
      console.error('[Dashboard] Fetch error:', err);
      setLoadingError('Unable to load dashboard. Please check your connection and try again.');
    });
}, [setContextUser]);
```

---

### 2. **Network Error Detection**

**Point of Detection:**
```typescript
// gabaylakad-app/frontend/src/utils/fetchWithAuth.ts (lines 15-19)

let response: Response;
try {
  response = await fetch(input, init);
} catch (err) {
  // Network error - CAUGHT HERE when backend is offline
  throw new Error('Network error. Please check your connection.');
}
```

**Error Message:** 
```
"Network error. Please check your connection."
```

**Triggered When:**
- Backend server is completely down
- Network is unreachable
- CORS is misconfigured
- DNS resolution fails
- Connection timeout

---

### 3. **Individual Component Behavior**

When dashboard components fetch data individually:

#### **DashboardActivityCard**
```tsx
// src/components/DashboardComp/DashboardCard/DashboardActivityCard.tsx (lines 23-51)

const fetchData = async (isBackground = false) => {
  if (!isBackground) setLoading(true);
  else setRefreshing(true);
  
  try {
    const res = await fetchActivity();
    if (mounted) {
      if (res && Object.keys(res).length > 0) {
        setData(res);
      }
      setError(null);
    }
  } catch (err) {
    if (mounted) {
      console.error('[DashboardActivityCard] Fetch error:', err);
      if (!isBackground) setError('Unavailable');  // ← Shows this
    }
  }
};
```

**UI Display:**
- ❌ Shows: **"Unavailable"** (red error state)
- ⏳ Still retries in background every 5 seconds
- 📊 Card shows shimmer/skeleton loader (not actual data)

#### **DashboardBatteryCard**
```tsx
// Similar pattern - shows "Unavailable" when fetch fails
```

#### **DashboardLocationCard**
```tsx
// Similar pattern - shows empty state with error message
```

---

### 4. **Alert/Emergency Fetching**

**In Header Component:**
```tsx
// src/components/HeaderComp/Header.tsx (lines 72-81)

const fetchAlerts = async () => {
  setLoadingAlerts(true);
  try {
    const res = await fetchWithAuth('/api/dashboard/emergency');
    const data = await res.json();
    let arr = Array.isArray(data?.data) ? data.data : [];
    setAlerts(arr.slice(0, 5));
  } catch {
    setAlerts([]);  // ← Falls back to empty array
  }
  setLoadingAlerts(false);
};
```

**UI Display:**
- ✅ No error is shown to user
- ❌ Alert bell appears empty (no alerts)
- This is **silent failure** - user might not know backend is down

---

### 5. **Socket.io Real-Time Connection**

**Real-Time Events Connection:**
```typescript
// src/hooks/useHistorySocket.ts (lines 105-120)

const socket: Socket = io(backendUrl, {
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  reconnectionAttempts: 10
});

socket.on('connect', () => {
  console.log('✅ [useHistorySocket] Connected to server');
  setConnected(true);
  setError(null);
});

socket.on('disconnect', (reason: string) => {
  console.log(`⚠️ [useHistorySocket] Disconnected: ${reason}`);
  setConnected(false);  // ← Sets connected flag to false
});

socket.on('connect_error', (err: any) => {
  setError('Real-time connection failed');
  setConnected(false);
});
```

**UI Display:**
- ⚠️ Real-time features stop working
- 🔄 Automatically attempts to reconnect (up to 10 times)
- 📊 Falls back to polling for data
- No user-visible notification (unless component checks `connected` flag)

---

## Visual UI States

### **State 1: Loading (Initial)**
```
┌─────────────────────────┐
│  DASHBOARD              │
├─────────────────────────┤
│  [Loading...] 🔄        │
│  Fetching data...       │
│                         │
│  Card 1: [Shimmer]      │
│  Card 2: [Shimmer]      │
│  Card 3: [Shimmer]      │
└─────────────────────────┘
```

### **State 2: Backend Offline (Current Behavior)**
```
┌─────────────────────────┐
│  DASHBOARD              │
├─────────────────────────┤
│  ⚠️ ERROR                │
│  "Unable to load        │
│   dashboard. Please     │
│   check your            │
│   connection..."        │
│                         │
│  Card 1: [Empty]        │
│  Card 2: "Unavailable"  │
│  Card 3: [Empty]        │
└─────────────────────────┘
```

### **State 3: Partial Load (Some Cards Fail)**
```
┌─────────────────────────┐
│  DASHBOARD              │
├─────────────────────────┤
│  Battery: 85% ✅        │
│  Location: [Map] ✅     │
│  Activity: "Unavail..."│❌
│  Emergency: [Empty]    │❌
└─────────────────────────┘
```

---

## Specific Page Behaviors

### **Dashboard Page**
| Component | Backend Down | UI Behavior |
|-----------|--------------|-------------|
| Header Card | ❌ | Shows "Name pending", "-" for details |
| Location Card | ❌ | Shows map with no devices/data |
| Battery Card | ❌ | Shows "Unavailable" |
| Activity Card | ❌ | Shows "Unavailable" |
| Emergency Card | ❌ | Shows empty/no alerts |
| Sensor Card | ❌ | Shows loading spinner indefinitely |
| Overall Error | ❌ | Red error banner at top |

### **History Page**
| Element | Backend Down | UI Behavior |
|---------|--------------|-------------|
| History Data | ❌ | Shows "Unable to load history" |
| Charts/Graphs | ❌ | Empty, no data to display |
| Export PDF Button | ❌ | Still visible but will fail if clicked |
| Date Range Picker | ✅ | Still functional |

### **Location Page**
| Element | Backend Down | UI Behavior |
|---------|--------------|-------------|
| Map | ⚠️ | Map displays but no device markers |
| Device List | ❌ | Shows "Loading..." indefinitely or empty |
| Refresh Button | ❌ | Clicking shows temporary loading state but fails |

### **Profile Page**
| Element | Backend Down | UI Behavior |
|---------|--------------|-------------|
| User Info | ❌ | Blank fields or previous cached data |
| Settings | ⚠️ | Can edit form but save will fail |
| Change Password | ❌ | Form visible but submit fails with error |
| Logout | ✅ | Works (local-only operation) |

---

## Error Messages Users See

### **When Backend is Down:**

1. **Dashboard Page:**
   ```
   Unable to load dashboard. Please check your connection and try again.
   ```

2. **History Page:**
   ```
   Unable to load history. Please try again.
   ```

3. **Individual Card Failures:**
   ```
   Unavailable
   ```

4. **Manual API Calls (Export PDF, etc):**
   ```
   Network error. Please check your connection.
   ```

5. **Change Password/Settings:**
   ```
   Network error. Please try again.
   ```

---

## Polling & Auto-Retry Behavior

### **Dashboard Polling**
```typescript
// src/hooks/usePolling.ts
usePolling(fetchData, 5000);  // Retries every 5 seconds
```

**What Happens:**
- ✅ Automatically polls dashboard every 5 seconds
- ✅ If backend comes back online, data loads automatically
- ❌ User sees repeated error messages during polling
- ⚠️ May cause console spam with error logs

### **Component-Level Polling**
```typescript
// Each card (Activity, Battery, Location) polls every 5-10 seconds
const interval = setInterval(() => fetchData(true), 5000);
```

**Result:**
- Multiple fetch attempts simultaneously
- Heavy network traffic once backend is back
- User experience improves automatically when service recovers

---

## Token Refresh Behavior When Backend is Down

### **Current Implementation:**
```typescript
// When 401/403 occurs and token refresh fails
if (!refreshRes.ok) {
  console.error('[fetchWithAuth] Token refresh failed, clearing tokens');
  sessionStorage.removeItem('accessToken');
  sessionStorage.removeItem('refreshToken');
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  window.location.href = '/login';  // ← REDIRECTS TO LOGIN
}
```

**Problem:**
- If backend is down, refresh token endpoint also fails
- User gets redirected to login screen
- **User loses session even though it's not their fault**
- Must log in again when backend comes back

---

## Socket.io Reconnection Behavior

```typescript
const socket: Socket = io(backendUrl, {
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  reconnectionAttempts: 10
});
```

**Timeline:**
```
Attempt 1: Delay 1000ms
Attempt 2: Delay 1000ms  
Attempt 3: Delay 2000ms
...
Attempt 10: Delay 5000ms (max)
After 10 failures: Give up
```

**Total Timeout:** ~30 seconds before giving up

**User Experience:**
- Real-time features don't work
- Falls back to polling
- After 10 failed attempts, Socket.io stops trying
- Must refresh page manually to try again

---

## Issues & Limitations

### ❌ **Current Problems:**

1. **Generic Error Messages**
   - User can't tell if it's network, backend, or permissions issue
   - No clear guidance on what to do

2. **User Logout on Network Error**
   - If refresh token request fails, user is logged out
   - Should implement exponential backoff instead

3. **Silent Failures**
   - Some components (like alerts) silently fail
   - User doesn't know if they're not getting important alerts

4. **No Offline Mode**
   - No cached data fallback
   - No indication of which data is stale

5. **Uncontrolled Polling**
   - Multiple components polling independently
   - Can create network congestion when service recovers

6. **Long Socket.io Timeout**
   - ~30 seconds before giving up
   - UI may feel unresponsive during this period

7. **No "Reconnecting..." Indicator**
   - User has no visual feedback about reconnection attempts
   - Might think app is frozen

8. **No Backend Status Check**
   - No dedicated health check UI
   - No way to manually verify backend is online

---

## Recommended Improvements

### 1. **Add Backend Status Indicator**
```
┌─────────────────────────┐
│  🔴 Backend Offline     │
│  Attempting to connect...│
└─────────────────────────┘
```

### 2. **Implement Exponential Backoff**
```typescript
// Instead of redirecting to login, retry with backoff
// And show countdown to next retry
```

### 3. **Cache Last Known Data**
```typescript
// Store last successful API response
// Show "Last updated: 2 minutes ago" indicator
```

### 4. **Unified Error UI Component**
```tsx
<BackendStatus connected={connected} error={connectionError} />
// Shows at top of app, not scattered across pages
```

### 5. **Dedicated Offline Page**
```
When Backend is Down:
- Show maintenance message
- Offer estimated recovery time
- Provide support contact info
- Auto-refresh page periodically
```

---

## Testing Backend Offline State

### **How to Test:**

1. **Stop Backend:**
   ```bash
   # Terminal where backend is running
   Ctrl+C
   ```

2. **Observe in Frontend:**
   - Error messages appear
   - Polling continues (every 5 seconds)
   - Charts remain empty
   - Some cards show "Unavailable"

3. **Check Browser Console:**
   ```
   [Dashboard] Fetch error: Network error...
   [DashboardActivityCard] Fetch error...
   ⚠️ [useHistorySocket] Disconnected: transport error
   ```

4. **Wait ~30 Seconds:**
   - Socket.io stops trying after 10 failed attempts

5. **Restart Backend:**
   ```bash
   npm run dev
   ```

6. **Observe Recovery:**
   - After polling interval (~5 sec), data reloads
   - Charts populate with data
   - Cards update normally
   - No user action needed

---

## Browser Network Simulation

### **Test Network Offline:**

**Chrome DevTools:**
```
1. Open DevTools (F12)
2. Go to "Network" tab
3. Click "Offline" dropdown at top
4. Select "Offline"
5. Observe UI behavior
6. Switch back to "Online" to recover
```

**Expected Behavior:**
- All API calls fail immediately (no timeout wait)
- Error messages show quickly
- Polling continues trying
- UI recovers when switched back to Online

---

## Summary Table

| Scenario | Current Behavior | User Sees |
|----------|------------------|-----------|
| Backend stopped | Generic error msg | ⚠️ Generic "check connection" |
| Network offline | Network error caught | ❌ "Network error" message |
| Slow backend | Long spinner | ⏳ Appears frozen (no feedback) |
| Partial failure | Some cards fail | ⚠️ Mixed state (confusing) |
| Backend recovers | Auto-reload via polling | ✅ Auto-recovers (no refresh needed) |
| Token expires + offline | Forced logout | ❌ Redirects to login (harsh) |
| Socket.io fails | Falls back to polling | ✅ Works but delayed |

---

## Conclusion

Your frontend has **basic error handling** but lacks a **dedicated offline/error UI state**. The app:

✅ **Does:**
- Catch network errors
- Show generic error messages  
- Auto-retry periodically
- Fall back to polling
- Redirect to login on auth failure

❌ **Doesn't:**
- Show "Backend Offline" indicator
- Cache previous data
- Provide reconnection countdown
- Handle graceful degradation
- Distinguish between error types
- Show partial data from working endpoints

**Recommendation:** Implement a global `BackendStatus` component that shows connection state prominently when backend is offline.

