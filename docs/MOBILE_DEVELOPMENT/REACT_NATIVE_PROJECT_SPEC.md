# Gabaylakad Mobile App - React Native Specification

**Status:** In Development  
**Target Release:** Dec 30, 2025  
**Platform:** Android Only  
**Framework:** React Native + TypeScript  
**Real-time Backend:** Socket.io  
**Maps:** Mapbox GL  
**Notifications:** Firebase Cloud Messaging  
**Testing Device:** Your Android Phone  

---

## 📱 App Overview

A native Android companion app for the Gabaylakad Smart Cane system built with React Native, allowing caregivers to:
- Track real-time location of smart cane users (live updates)
- View device status, battery level, and connectivity
- Receive emergency alerts and push notifications
- Access detailed trip history and analytics
- Trigger emergency calls/SMS
- View nearest landmarks and POI information
- Support offline mode with local caching

---

## ✨ Why React Native for This Project?

1. **Code Reuse** - Share logic with React frontend (60%+ code sharing)
2. **Development Speed** - You already know React and TypeScript
3. **Performance** - Native performance for real-time tracking
4. **Single Codebase** - Compile to Android (iOS later if needed)
5. **Hot Reload** - Instant feedback during development
6. **Rich Ecosystem** - Great libraries for maps, notifications, location
7. **Community** - Massive community support

---

## 🎯 MVP Features (Dec 15 Beta)

### Screen 1: Authentication
**Login Screen**
- Email/password input fields
- "Remember me" checkbox
- Login button with loading state
- Error message display
- Connect to backend API (`/api/auth/login`)
- Store JWT token securely (AsyncStorage)

**Features:**
- Form validation
- Loading indicators
- Error handling
- Session persistence (remember login)
- Token refresh mechanism

---

### Screen 2: Map Screen (Main)
**Real-time Location Display**
- Mapbox GL map centered on device location
- Live marker for smart cane user
- Marker updates via Socket.io (1-2 second refresh)
- Smooth marker animation
- Direction/bearing indicator (rotating arrow)
- Current location button (center on user)

**Map Controls**
- Zoom in/out buttons
- Satellite/standard view toggle
- Follow/tracking mode toggle
- Refresh button (manual location update)

**Status Overlay (Bottom Sheet)**
- Device name
- User name (blind person)
- Serial number
- Battery level with color indicator
  - Green: > 50%
  - Orange: 20-50%
  - Red: < 20%
- Signal strength (WiFi icon)
- Last update time (e.g., "2 mins ago")
- Online/offline status badge
- Nearest landmark/POI

**Quick Action Buttons**
- SOS/Emergency button (red, prominent)
- Device info button
- Refresh location button

---

### Screen 3: History Screen
**Trip List**
- Daily trips with cards showing:
  - Start time & date
  - End time
  - Duration (human readable)
  - Distance (km)
  - Trip status (completed, ongoing)
  - Starting location
  
**Features:**
- Infinite scroll / pagination
- Filter by date range (date picker)
- Search by location
- Tap to view trip details
- Pull-to-refresh
- Offline support (cached data)

**Trip Detail View**
- Trip duration & distance
- Start and end locations (addresses)
- Route preview (polyline on map)
- Waypoints list
- Speed graph (if available)
- Export to PDF

---

### Screen 4: Alerts Screen
**Alert/Emergency History**
- List of past alerts and emergencies
- Alert type badge (emergency, low battery, offline, etc.)
- Time and location
- Status (resolved, pending, active)
- Severity indicator (color coded)

**Features:**
- Filter by type
- Filter by status
- Tap to view details
- Call emergency contact from app
- Send SMS from app

---

### Screen 5: Settings Screen
**User Settings**
- Profile information display
- Device list (if multiple devices)
- Notification preferences
  - Enable/disable alerts
  - Alert types to receive
  - Sound and vibration
- App theme (light/dark mode)
- Logout button

---

## 🔌 Real-time Socket.io Integration

**Events to Listen:**

```typescript
socket.on('device:location-update', (data) => {
  // Update marker on map
  // Update last location in state
  // Animate marker to new position
});

socket.on('device:status-update', (data) => {
  // Update battery level
  // Update online/offline status
  // Update signal strength
});

socket.on('alert:emergency', (data) => {
  // Show prominent emergency alert
  // Send local push notification
  // Trigger sound/vibration
});

socket.on('alert:notification', (data) => {
  // Show push notification
  // Add to alerts history
});

socket.on('device:connect', (data) => {
  // Update device status to online
  // Show "Device came online" notification
});

socket.on('device:disconnect', (data) => {
  // Update device status to offline
  // Show "Device went offline" notification
  // Stop real-time updates (fall back to HTTP polling)
});
```

---

## 📍 Location Services

**Permissions Needed:**
- `ACCESS_FINE_LOCATION` - GPS location
- `ACCESS_COARSE_LOCATION` - Network-based location
- `INTERNET` - API calls
- `POST_NOTIFICATIONS` - Push notifications

**Location Tracking:**
- Get device's current GPS location (for reference)
- Display smart cane location from backend
- Update interval: 1-2 seconds (via Socket.io)
- Background location request (low battery, etc.)

---

## 🔔 Firebase Push Notifications

**Notification Types:**

1. **Emergency Alert**
   - Title: "⚠️ EMERGENCY ALERT"
   - Body: "Device triggered emergency"
   - Sound: Loud alert tone
   - Priority: Highest
   - Action: Tap to view location

2. **Device Offline**
   - Title: "🔴 Device Offline"
   - Body: "Lost connection to smart cane"
   - Sound: Notification tone
   - Priority: High
   - Action: Tap to retry connection

3. **Low Battery**
   - Title: "🪫 Low Battery"
   - Body: "Device battery at 15%"
   - Sound: Normal
   - Priority: Normal
   - Action: Tap to view device

4. **Trip Completed**
   - Title: "✅ Trip Complete"
   - Body: "2.5 km trip from home to mall"
   - Sound: Soft chime
   - Priority: Low
   - Action: Tap to view trip details

---

## 💾 Local Data Storage (AsyncStorage + Realm)

**AsyncStorage (Small data):**
```typescript
- authToken
- userId
- userPreferences
- notificationSettings
```

**Realm Database (Large data):**
```typescript
interface Device {
  deviceId: string;
  serialNumber: string;
  name: string;
  battery: number;
  isOnline: boolean;
  lastUpdate: Date;
  latitude: number;
  longitude: number;
  address: string;
  createdAt: Date;
}

interface Trip {
  tripId: string;
  deviceId: string;
  startTime: Date;
  endTime: Date;
  distance: number;
  duration: number;
  waypoints: Array<{
    lat: number;
    lon: number;
    time: Date;
  }>;
  startAddress: string;
  endAddress: string;
  synced: boolean;
}

interface LocationCache {
  id: string;
  deviceId: string;
  latitude: number;
  longitude: number;
  timestamp: Date;
  address: string;
  synced: boolean;
}

interface NotificationCache {
  id: string;
  type: string;
  title: string;
  body: string;
  timestamp: Date;
  read: boolean;
}
```

---

## 📊 Screen Navigation Flow

```
Splash Screen
    ↓
Login Screen → Home (Map Screen) ← Authentication Required
    ↓              ↓
    └─ Stores token → Bottom Tab Navigator
                      ├── Map Screen (Home)
                      ├── History Screen
                      ├── Alerts Screen
                      └── Settings Screen

Map Screen Details:
├── Mapbox view
├── Status sheet (swipe up)
├── Bottom buttons (SOS, Info, Refresh)
└── Loading states

History Screen Details:
├── Trip list
├── Filter/Search
├── Pull to refresh
└── Tap → Trip Detail → Map view

Alerts Screen Details:
├── Alert list
├── Filter/Search
└── Tap → Alert detail → Call/SMS options

Settings Screen Details:
├── Profile info
├── Device settings
├── Notification preferences
├── Theme toggle
└── Logout button
```

---

## 🎨 Design System

### Colors (iOS-inspired)
```typescript
export const Colors = {
  primary: '#007AFF',        // iOS Blue
  success: '#34C759',        // iOS Green
  warning: '#FF9500',        // iOS Orange
  danger: '#FF3B30',         // iOS Red
  gray: '#8E8E93',
  lightGray: '#F2F2F7',
  darkBg: '#1C1C1E',
  card: '#FFFFFF',
  text: '#000000',
  textSecondary: '#8E8E93',
};
```

### Typography
```typescript
export const Typography = {
  h1: { fontSize: 28, fontWeight: '700' },
  h2: { fontSize: 22, fontWeight: '600' },
  body: { fontSize: 16, fontWeight: '400' },
  caption: { fontSize: 12, fontWeight: '500' },
};
```

### Components
- Bottom sheet (status display)
- Card (trip, alert)
- Badge (status, alert type)
- Button (primary, secondary, danger)
- Input (text field)
- Alert (modal dialog)
- Loading spinner
- Toast notifications

---

## 🔐 Security Considerations

✅ **Secure Token Storage**
- Use React Native Keychain (or Secure Storage)
- Never store token in AsyncStorage (not secure)
- Implement token refresh on expiry

✅ **API Security**
- Use HTTPS in production
- Implement request signing
- Validate all responses
- Handle auth errors properly

✅ **Location Privacy**
- Only show location to authenticated users
- Don't cache location history permanently
- Clear sensitive data on logout

✅ **Firebase Security**
- Use Security Rules for Firestore
- Validate all requests on backend
- Never expose API keys in frontend code

---

## 📦 Dependencies (Final List)

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-native": "^0.72.0",
    "@react-navigation/native": "^6.1.0",
    "@react-navigation/bottom-tabs": "^6.5.0",
    "@react-navigation/stack": "^6.3.0",
    "react-native-screens": "^3.22.0",
    "react-native-safe-area-context": "^4.6.0",
    "react-native-gesture-handler": "^2.13.0",
    "react-native-reanimated": "^3.5.0",
    "@react-native-mapbox-gl/maps": "^8.6.0",
    "socket.io-client": "^4.5.0",
    "axios": "^1.6.0",
    "zustand": "^4.4.0",
    "@react-native-async-storage/async-storage": "^1.19.0",
    "realm": "^12.0.0",
    "@react-native-firebase/app": "^18.0.0",
    "@react-native-firebase/messaging": "^18.0.0",
    "react-native-push-notification": "^8.1.0",
    "react-native-geolocation-service": "^5.3.0",
    "react-native-permissions": "^3.9.0",
    "react-native-config": "^1.4.0",
    "react-native-paper": "^5.10.0",
    "moment": "^2.29.0",
    "lodash": "^4.17.0"
  }
}
```

---

## 📅 Development Phases

### Phase 1: Foundation (Nov 24-30)
**Goal:** Working MVP - can login and see map with live location

**Tasks:**
- [ ] Project setup with TypeScript
- [ ] Install and configure all dependencies
- [ ] Firebase setup and configuration
- [ ] Mapbox setup and initial map rendering
- [ ] Auth screen (login form)
- [ ] Backend API integration (login endpoint)
- [ ] AsyncStorage for token persistence
- [ ] Socket.io connection setup
- [ ] Basic navigation structure
- [ ] Map screen with marker
- [ ] Status display card
- [ ] Bottom tab navigation

**Deliverable:** Working demo by Nov 30

### Phase 2: Features (Dec 1-14)
**Goal:** Add all MVP features, stabilize

**Tasks:**
- [ ] Real-time location updates (Socket.io)
- [ ] Trip history screen & API integration
- [ ] Alerts screen & history
- [ ] Settings screen & preferences
- [ ] Dark mode support
- [ ] Emergency button (SOS)
- [ ] Firebase push notifications
- [ ] Local caching (Realm)
- [ ] Offline mode support
- [ ] Pull-to-refresh on screens
- [ ] Error handling & validation
- [ ] Loading states & spinners

**Deliverable:** Beta version Dec 15

### Phase 3: Polish & Release (Dec 16-30)
**Goal:** Production ready

**Tasks:**
- [ ] Bug fixes and testing
- [ ] Performance optimization
- [ ] Real device testing (your Android phone)
- [ ] APK build and signing
- [ ] User feedback implementation
- [ ] Documentation
- [ ] Final optimization
- [ ] Release APK

**Deliverable:** Production release Dec 30

---

## 🧪 Testing Checklist

### Functionality Tests
- [ ] Login/logout works
- [ ] Location updates in real-time
- [ ] Map markers render correctly
- [ ] Notifications are received
- [ ] Trip history loads and displays
- [ ] Emergency button triggers
- [ ] Offline mode works
- [ ] Settings can be changed

### Performance Tests
- [ ] Map smoothly updates location
- [ ] No memory leaks
- [ ] Battery drain is minimal
- [ ] Network latency handled gracefully

### Edge Cases
- [ ] App handles network timeout
- [ ] App handles missing permissions
- [ ] App handles GPS disabled
- [ ] App handles low battery
- [ ] App handles offline then online transition
- [ ] App handles device lock/unlock

---

## 📞 API Endpoints Used

```
Authentication:
  POST /api/auth/login
  POST /api/auth/logout
  POST /api/auth/refresh

Location:
  GET /api/dashboard/location
  GET /api/location/history/:device_id?startDate=&endDate=
  GET /api/location/history/serial/:serial_number

Device Info:
  GET /api/device/:device_id
  GET /api/dashboard/device-info

Real-time (Socket.io):
  device:location-update
  device:status-update
  alert:emergency
  alert:notification
  device:connect
  device:disconnect
```

---

## 🚀 Build Commands

```bash
# Development
npm start                    # Start Metro bundler
react-native run-android     # Build and run on device/emulator

# Release
cd android && ./gradlew assembleRelease
# APK location: android/app/build/outputs/apk/release/app-release.apk

# Clean
npm run clean               # Remove all build artifacts
```

---

## 📊 Project Stats

| Metric | Value |
|--------|-------|
| **Languages** | TypeScript, Java (minimal) |
| **Framework** | React Native 0.72+ |
| **Target OS** | Android 9+ (API 28+) |
| **Screens** | 5 main screens |
| **Real-time** | Socket.io |
| **Maps** | Mapbox GL |
| **Notifications** | Firebase Cloud Messaging |
| **Database** | Realm (local) |
| **Dev Timeline** | 37 days |
| **Team Size** | 1 developer + AI |
| **Status** | In Progress |

---

## 📝 Notes

- **Backend API:** Expected to be running on `http://localhost:5000` for development
- **Mapbox Token:** Needs to be in `.env` file
- **Firebase:** Project needs to be created and `google-services.json` placed in android/app/
- **Device Testing:** Real Android device recommended for proper testing
- **Performance:** Real-time updates optimized for minimal battery drain
- **Offline:** App should work with cached data when offline

**Last Updated:** Nov 24, 2025
