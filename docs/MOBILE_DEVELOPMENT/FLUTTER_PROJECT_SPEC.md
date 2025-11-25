# Gabaylakad Mobile App - Project Specification

**Status:** In Development  
**Target Release:** Dec 30, 2025  
**Platform:** Android Only  
**Framework:** Flutter + Dart  
**Real-time Backend:** Socket.io  
**Maps:** Mapbox GL  
**Notifications:** Firebase Cloud Messaging  
**Testing Device:** Your Android Phone  

---

## 📱 App Overview

A companion mobile application for the Gabaylakad Smart Cane system, allowing caregivers to:
- Track real-time location of smart cane users
- View device status and battery level
- Receive emergency alerts and notifications
- Access trip history and analytics
- Trigger emergency calls/SMS

---

## 🎯 MVP Features (Dec 15 Beta)

### 1. Authentication
- **Login Screen**
  - Email/password login
  - Token-based auth (use backend auth)
  - Remember login (secure storage)
  
- **Auth Flow**
  - Connect to existing backend API
  - Use JWT tokens
  - Handle session expiration
  - Logout functionality

### 2. Real-time Map
- **Map Display**
  - Mapbox GL integration
  - Real-time marker for device location
  - Zoom/pan controls
  - Current location indicator
  
- **Real-time Updates**
  - Socket.io connection to backend
  - Live location updates (1-2 second refresh)
  - Smooth marker animation
  - Bearing/direction indicator

- **Map Controls**
  - Zoom to device (button)
  - Center on current location
  - Satellite view toggle
  - Dark mode support

### 3. Device Status Panel
- **Status Display**
  - Device name
  - Battery level (%)
  - Signal strength
  - Last update time
  - Online/offline indicator
  
- **Smart Cane User Info**
  - User name
  - Serial number
  - Current location (address)
  - Nearest landmark/POI
  
- **Quick Stats**
  - Distance traveled today
  - Trip count
  - Active time

### 4. Emergency Controls
- **SOS Button**
  - Prominent red button
  - Tap to trigger emergency
  - Call emergency contact
  - Send SMS alert
  
- **Emergency History**
  - View past emergencies
  - Time and location
  - Resolution status

### 5. Trip History
- **History List**
  - Daily trips
  - Start/end time
  - Distance
  - Duration
  - Route preview
  
- **Filter/Search**
  - By date range
  - By location
  - By duration

### 6. Notifications
- **Alert Types**
  - Device offline alert
  - Low battery warning
  - Emergency triggered
  - Trip completed
  - Unusual activity
  
- **Smart Notification**
  - Heads-up notifications
  - Grouped notifications
  - Tap to view details

---

## 🗺️ API Integration Points

### Backend Endpoints Used:

**Authentication:**
```
POST /api/auth/login
POST /api/auth/logout
POST /api/auth/refresh
```

**Location:**
```
GET /api/dashboard/location          # Current location
GET /api/location/history/:device_id # Trip history
GET /api/location/history/serial/:serial_number
```

**Real-time (Socket.io):**
```
Events:
- device:location-update    # New location received
- device:status-update      # Device status changed
- alert:emergency           # Emergency triggered
- alert:notification        # Push notification
- device:connect            # Device came online
- device:disconnect         # Device went offline
```

**Device Info:**
```
GET /api/device/:device_id
GET /api/dashboard/device-info
```

---

## 💾 Local Data Storage (Isar)

**Collections:**
```dart
Device {
  id: int          // Primary key
  deviceId: String
  serialNumber: String
  name: String
  battery: int
  isOnline: bool
  lastUpdate: DateTime
  latitude: double
  longitude: double
  address: String
}

Trip {
  id: int
  deviceId: String
  startTime: DateTime
  endTime: DateTime
  distance: double
  waypoints: List<Location>
  synced: bool
}

LocationCache {
  id: int
  latitude: double
  longitude: double
  timestamp: DateTime
  synced: bool
}

NotificationCache {
  id: int
  title: String
  body: String
  timestamp: DateTime
  read: bool
}
```

---

## 📊 Screen Structure

```
App
├── SplashScreen
├── AuthScreen
│   └── LoginScreen
├── MainNavigator
│   ├── MapScreen (Home)
│   ├── HistoryScreen
│   ├── AlertsScreen
│   └── SettingsScreen
└── DetailScreen
    ├── DeviceDetailScreen
    └── TripDetailScreen
```

---

## 🎨 UI/UX Design

### Color Scheme (iOS-inspired)
```dart
- Primary: #007AFF (iOS Blue)
- Success: #34C759 (iOS Green)
- Warning: #FF9500 (iOS Orange)
- Danger: #FF3B30 (iOS Red)
- Background: #F2F2F7 (iOS Light Gray)
- Card: #FFFFFF / #1C1C1E (dark)
```

### Typography
```dart
- Title: 28px, weight 700
- Heading: 22px, weight 600
- Body: 16px, weight 400
- Caption: 12px, weight 500
```

### Components
- BottomNavigationBar (4 screens)
- FloatingActionButton (SOS)
- Status cards with badges
- Smooth transitions & animations
- Material Design + iOS aesthetics

---

## 🔐 Security

- ✅ Secure token storage (use `flutter_secure_storage`)
- ✅ API key handling via .env file
- ✅ SSL pinning for API calls
- ✅ Firebase token refresh
- ✅ No hardcoded credentials
- ✅ Encrypted local database

---

## 📅 Development Phases

### Phase 1: Foundation (Nov 24-30)
**Goal:** Working MVP - can login and see map with live location

- [x] Project setup & dependencies
- [ ] Auth screens & backend integration
- [ ] Map screen with Mapbox
- [ ] Socket.io real-time connection
- [ ] Device status display

**Deliverable:** Working demo by Nov 30

### Phase 2: Features (Dec 1-14)
**Goal:** Add all MVP features, stabilize

- [ ] Trip history screen
- [ ] Emergency button & alerts
- [ ] Notifications (Firebase)
- [ ] Offline support (Isar caching)
- [ ] Settings screen
- [ ] Dark mode

**Deliverable:** Beta version Dec 15

### Phase 3: Polish (Dec 16-30)
**Goal:** Production ready

- [ ] Bug fixes & optimization
- [ ] Performance tuning
- [ ] Real device testing
- [ ] UX improvements
- [ ] APK build & distribution

**Deliverable:** Production release Dec 30

---

## 🧪 Testing Strategy

### Unit Tests
- API service tests
- State management tests
- Utility function tests

### Widget Tests
- Screen rendering
- User interaction
- Navigation flow

### Integration Tests
- Real backend connection
- Socket.io updates
- Location tracking

### Manual Testing
- On your Android device
- Network conditions (online/offline)
- Low battery scenarios
- Emergency triggers

---

## 📦 Build & Distribution

**Build APK:**
```bash
flutter build apk --release
```

**Location:** `mobile/build/app/outputs/flutter-apk/app-release.apk`

**Installation on device:**
```bash
flutter install
```

**Distribution:**
- Not going to Play Store (internal only)
- Share APK directly
- Can be sideloaded on Android

---

## 🔗 External Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| firebase_core | latest | Firebase initialization |
| firebase_messaging | latest | Push notifications |
| mapbox_gl | ^0.16.0 | Map display |
| socket_io_client | ^2.0.0 | Real-time updates |
| http | ^1.1.0 | API calls |
| riverpod | ^2.4.0 | State management |
| isar | ^3.1.0 | Local database |
| go_router | ^11.0.0 | Navigation |
| intl | ^0.19.0 | Localization |
| flutter_secure_storage | ^9.0.0 | Secure token storage |

---

## 📞 Support Contacts

**Backend API:** http://localhost:5000 (development)

**Mapbox Support:** https://docs.mapbox.com/android-sdk/

**Firebase Support:** https://firebase.google.com/docs

**Flutter Docs:** https://flutter.dev/docs

---

## 📝 Notes

- **Session:** Solo developer (you + AI assistant)
- **Timeline:** 37 days total (Nov 24 - Dec 30)
- **Priority:** Performance & real-time accuracy
- **Constraint:** Android only (no iOS)
- **Goal:** Working production app by Dec 30

**Last Updated:** Nov 24, 2025
