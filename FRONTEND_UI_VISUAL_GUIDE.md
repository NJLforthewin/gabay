# Frontend UI Behavior - Visual Guide

## Quick Reference: What Users See When Backend is Down

---

## DASHBOARD PAGE

### ✅ Backend Running
```
┌─────────────────────────────────────┐
│         Dashboard                   │
├─────────────────────────────────────┤
│  User: John Doe                 👤  │
│  Status: Online                 🟢  │
├─────────────────────────────────────┤
│  📍 Location        🔋 Battery      │
│  [Map with device]  [85%]           │
│  Last seen: 2m ago  Charging...     │
├─────────────────────────────────────┤
│  🚨 Emergency       📊 Activity     │
│  No alerts          10 events       │
│  Last 2 days                        │
├─────────────────────────────────────┤
│  💧 Night Reflector 🌙 Sensor Log   │
│  Status: ON         Recent data...  │
│  Last checked: 30s                  │
└─────────────────────────────────────┘
```

### ❌ Backend Down
```
┌─────────────────────────────────────┐
│         Dashboard                   │
├─────────────────────────────────────┤
│  ⚠️  ERROR                          │
│  "Unable to load dashboard.         │
│   Please check your connection      │
│   and try again."                   │
│                                     │
├─────────────────────────────────────┤
│  📍 Location        🔋 Battery      │
│  [Map empty]        "Unavailable"   │
│  No devices         [-]             │
├─────────────────────────────────────┤
│  🚨 Emergency       📊 Activity     │
│  "Unavailable"      "Unavailable"   │
│  No data                            │
├─────────────────────────────────────┤
│  💧 Night Reflector 🌙 Sensor Log   │
│  [Loading...]       [Loading...]    │
│  Still trying...    Retrying...     │
└─────────────────────────────────────┘
```

---

## HEADER COMPONENT

### ✅ Backend Running
```
┌─────────────────────────────────────────┐
│ [Device: GL001]    [Alerts: 3] 🔔       │
│ User: Jane Doe                    [👤]  │
└─────────────────────────────────────────┘
```

Clicking alert bell:
```
┌──────────────────┐
│ 🔔 Alerts (3)    │
├──────────────────┤
│ ⚠️ Water detected│  2m ago
│ ⚠️ Battery low   │  15m ago
│ ⚠️ Offline alert │  1h ago
└──────────────────┘
```

### ❌ Backend Down
```
┌─────────────────────────────────────────┐
│ [Device: GL001]    [Alerts: 0] 🔔       │
│ User: Pending...                  [👤]  │
└─────────────────────────────────────────┘
```

Clicking alert bell:
```
┌──────────────────┐
│ 🔔 Alerts        │
├──────────────────┤
│ (No alerts)      │
│                  │
│ [Backend down]   │
└──────────────────┘
```

---

## INDIVIDUAL CARD STATES

### Location Card

**✅ Working:**
```
┌────────────────────┐
│ 📍 Location        │
├────────────────────┤
│                    │
│ [MAP WITH MARKER]  │
│   14.6°N, 120.9°E  │
│                    │
│ Last seen: 2m ago  │
├────────────────────┤
│ [Refresh Button]   │
└────────────────────┘
```

**❌ Backend Down:**
```
┌────────────────────┐
│ 📍 Location        │
├────────────────────┤
│                    │
│ [EMPTY MAP]        │
│ No devices         │
│                    │
│                    │
├────────────────────┤
│ [Refresh Button]   │
└────────────────────┘
```

---

### Battery Card

**✅ Working:**
```
┌──────────────────┐
│ 🔋 Battery       │
├──────────────────┤
│ 85%              │
│ [████░░░░░░]     │
│ Charging...      │
│ 2.5 hours        │
│ remaining        │
└──────────────────┘
```

**❌ Backend Down:**
```
┌──────────────────┐
│ 🔋 Battery       │
├──────────────────┤
│ "Unavailable"    │
│ [××××××××××]     │
│ --               │
│ Unable to fetch  │
│ data             │
└──────────────────┘
```

---

### Activity Card

**✅ Working:**
```
┌─────────────────────┐
│ 📊 Activity (24h)   │
├─────────────────────┤
│ Peak: 2-3 PM        │
│ Total: 128 events   │
│ Obstacle: 3x        │
│ Fall alert: 0x      │
│ [Last 10 events]    │
└─────────────────────┘
```

**⏳ Loading:**
```
┌─────────────────────┐
│ 📊 Activity (24h)   │
├─────────────────────┤
│ [░░░░░░░░░░░] 40%   │
│ [░░░░░░░░░░░]       │
│ [░░░░░░░░░░░]       │
│ [░░░░░░░░░░░]       │
│ Loading...          │
└─────────────────────┘
```

**❌ Backend Down (keeps loading):**
```
┌─────────────────────┐
│ 📊 Activity (24h)   │
├─────────────────────┤
│ [░░░░░░░░░░░] 🔄    │
│ [░░░░░░░░░░░]       │
│ [░░░░░░░░░░░]       │
│ [░░░░░░░░░░░]       │
│ Retrying...         │
│ (retries every 5s)  │
└─────────────────────┘
```

---

## HISTORY PAGE

### ✅ Backend Running
```
┌─────────────────────────────┐
│ History Report              │
├─────────────────────────────┤
│ Date Range: [Nov 20 - 25]   │
│                             │
│ 📈 Charts:                  │
│ ├─ Activity by Hour         │
│ ├─ Event Distribution       │
│ ├─ Top 5 Locations          │
│ └─ Daily Distance           │
│                             │
│ 📊 Statistics:              │
│ ├─ Total Distance: 12.3 km  │
│ ├─ Peak Activity: 2-3 PM    │
│ ├─ Safety Events: 2         │
│ └─ Device Uptime: 98.5%     │
│                             │
│ [PDF Export Button]         │
└─────────────────────────────┘
```

### ❌ Backend Down
```
┌─────────────────────────────┐
│ History Report              │
├─────────────────────────────┤
│ Date Range: [Nov 20 - 25] ✅│
│                             │
│ 📈 Charts:                  │
│ ├─ [No data]                │
│ ├─ [No data]                │
│ ├─ [No data]                │
│ └─ [No data]                │
│                             │
│ 📊 Statistics:              │
│ ├─ Total Distance: --       │
│ ├─ Peak Activity: --        │
│ ├─ Safety Events: --        │
│ └─ Device Uptime: --        │
│                             │
│ ⚠️ "Unable to load history" │
│ [PDF Export Button] (fails) │
└─────────────────────────────┘
```

---

## LOCATION PAGE

### ✅ Backend Running
```
┌────────────────────────────────┐
│ 🗺️  Location Tracking          │
├────────────────────────────────┤
│                                │
│  [MAP WITH DEVICE MARKERS]     │
│  ┌──────────────────────────┐  │
│  │ 🔴 Device: GL001        │  │
│  │ Last: 14.60°N, 120.98°E │  │
│  │ Updated: 2m ago         │  │
│  └──────────────────────────┘  │
│                                │
│ Device List:                   │
│ [GL001] - Online 🟢   [Details]
│ [GL002] - Offline 🔴  [Details]
│                                │
│ [Refresh] [Follow] [Stats]     │
└────────────────────────────────┘
```

### ❌ Backend Down
```
┌────────────────────────────────┐
│ 🗺️  Location Tracking          │
├────────────────────────────────┤
│                                │
│  [EMPTY MAP - NO MARKERS]      │
│  ┌──────────────────────────┐  │
│  │ No devices loaded        │  │
│  │ Check connection         │  │
│  └──────────────────────────┘  │
│                                │
│ Device List:                   │
│ [Loading...]    [Details]      │
│ [Retrying...]   [Details]      │
│                                │
│ [Refresh] [Follow] [Stats]     │
│ (Refresh will fail)            │
└────────────────────────────────┘
```

---

## PROFILE PAGE

### ✅ Backend Running
```
┌──────────────────────────┐
│ Profile Settings         │
├──────────────────────────┤
│ Name: John Doe           │
│ Email: john@example.com  │
│ Device: GL001 ✅         │
│ Blind Name: John         │
│ Impairment: Partial      │
│                          │
│ [Change Password] ✅     │
│ [Update Profile] ✅      │
│ [Logout] ✅              │
└──────────────────────────┘
```

**Change Password Dialog:**
```
┌──────────────────────┐
│ Change Password      │
├──────────────────────┤
│ Current: [●●●●●●]    │
│ New:     [●●●●●●]    │
│ Confirm: [●●●●●●]    │
│                      │
│ [Cancel] [Update]    │
│          (enabled)   │
└──────────────────────┘
```

### ❌ Backend Down
```
┌──────────────────────────┐
│ Profile Settings         │
├──────────────────────────┤
│ Name: John Doe (cached)  │
│ Email: john@example.com  │
│ Device: GL001 (cached)   │
│ Blind Name: John         │
│ Impairment: Partial      │
│                          │
│ ⚠️ [Change Password] ❌   │
│ ⚠️ [Update Profile] ❌    │
│ ✅ [Logout]              │
└──────────────────────────┘
```

**Change Password Dialog (If Clicked):**
```
┌──────────────────────┐
│ Change Password      │
├──────────────────────┤
│ Current: [●●●●●●]    │
│ New:     [●●●●●●]    │
│ Confirm: [●●●●●●]    │
│                      │
│ ❌ "Network error.   │
│    Please try again" │
│                      │
│ [Cancel] [Update]    │
│          (disabled)  │
└──────────────────────┘
```

---

## ERROR MESSAGE LOCATIONS

### Dashboard Page
```
┌─────────────────────────────┐
│  ⚠️ ERROR AT TOP            │◄─── Error banner here
│  "Unable to load dashboard" │
├─────────────────────────────┤
│                             │
│  [Cards showing errors]     │
│                             │
└─────────────────────────────┘
```

### Individual Cards
```
┌──────────────────┐
│ 🔋 Battery       │
├──────────────────┤
│ "Unavailable"    │◄─── Error text replaces data
│                  │
└──────────────────┘
```

### History Page
```
┌─────────────────────────────┐
│ History Report              │
├─────────────────────────────┤
│ Date Range: [Nov 20-25]     │
│ ⚠️ "Unable to load history" │◄─── Inline error
│                             │
│ [Empty charts]              │
│ [Empty statistics]          │
└─────────────────────────────┘
```

---

## LOADING STATES

### Skeleton/Shimmer (Indicates Loading)
```
┌──────────────────────┐
│ 🔋 Battery           │
├──────────────────────┤
│ [░░░░░░░░░░░░░░░░]  │  ◄─ Gray shimmer
│ [░░░░░░░░░░░░░░░░]  │
│ [░░░░░░░░░░░░░░░░]  │
│ Loading...           │
└──────────────────────┘
```

### Spinner (Retrying)
```
┌──────────────────────┐
│ 📊 Activity          │
├──────────────────────┤
│ ⟳ Retrying...        │  ◄─ Spinning indicator
│                      │    (retries every 5s)
│                      │
└──────────────────────┘
```

---

## RECOVERY TIMELINE

### When Backend is Restarted

**0 sec - Backend stops:**
```
User is on Dashboard
All cards show normal data
```

**1 sec - User notices:**
```
⚠️ ERROR message appears
Cards start showing "Unavailable"
```

**5 sec - First retry:**
```
Still showing error
But polling has run once (no change)
```

**10 sec - Second retry:**
```
Error still present
No feedback to user about retries
```

**30 sec - Backend restarts:**
```
npm run dev
Backend is now running
```

**35 sec - Polling finds backend:**
```
✅ Data refreshes automatically
All cards show fresh data
Error messages disappear
No user action needed
```

---

## Browser Console Output

### When Backend is Down:

```console
[Dashboard] Fetch error: Network error. Please check your connection.
[DashboardActivityCard] Fetch error: Network error
[DashboardBatteryCard] Fetch error: Network error
[fetchWithAuth] Got 401/403, attempting to refresh token...
[fetchWithAuth] Token refresh failed, clearing tokens
⚠️ [useHistorySocket] Disconnected: transport error
```

(This repeats every 5 seconds from polling)

### After Backend Recovers:

```console
✅ [useHistorySocket] Connected to server
[Dashboard] Fetch successful
[DashboardActivityCard] Fetch successful
[DashboardBatteryCard] Fetch successful
```

---

## Summary: What Users See

| Time | What Happens | What User Sees |
|------|--------------|-----------------|
| 0s | Backend stops | Normal dashboard |
| 2s | Polling fails | Red error message |
| 5s | Retry #1 | Same error (no feedback) |
| 10s | Retry #2 | Still showing error |
| 30s | Backend restarts | - |
| 35s | Polling succeeds | ✅ Auto-refreshes to normal |

**Good:** Auto-recovery without manual refresh  
**Bad:** User gets frustrated seeing same error for 30+ seconds

