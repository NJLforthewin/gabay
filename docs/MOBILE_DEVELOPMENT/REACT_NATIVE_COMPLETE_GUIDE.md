# Gabaylakad Mobile Development - Complete Guide

## 📱 Tech Stack Overview

| Component | Technology | Reason |
|-----------|-----------|--------|
| **Framework** | React Native | Leverage existing React knowledge |
| **Language** | TypeScript | Type safety & better DX |
| **Navigation** | React Navigation | Industry standard |
| **State Management** | Zustand | Simple, lightweight, powerful |
| **Maps** | Mapbox GL | Match frontend, powerful features |
| **Real-time** | Socket.io | Live location updates |
| **Notifications** | Firebase Cloud Messaging | Reliable push notifications |
| **Local Database** | AsyncStorage + Realm | Offline support & caching |
| **HTTP Client** | Axios | Promise-based, interceptors |
| **Backend** | Express + TypeScript | Your existing tech |
| **Target Platform** | Android | Skip iOS for now |

---

## 📦 Complete Dependencies List

### Navigation & UI
```json
{
  "@react-navigation/native": "^6.1.0",
  "@react-navigation/bottom-tabs": "^6.5.0",
  "@react-navigation/stack": "^6.3.0",
  "react-native-screens": "^3.22.0",
  "react-native-safe-area-context": "^4.6.0",
  "react-native-gesture-handler": "^2.13.0",
  "react-native-reanimated": "^3.5.0",
  "react-native-paper": "^5.10.0"
}
```

### Maps & Location
```json
{
  "@react-native-mapbox-gl/maps": "^8.6.0",
  "react-native-geolocation-service": "^5.3.0",
  "react-native-permissions": "^3.9.0"
}
```

### Real-time & API
```json
{
  "socket.io-client": "^4.5.0",
  "axios": "^1.6.0",
  "react-native-config": "^1.4.0"
}
```

### State Management
```json
{
  "zustand": "^4.4.0"
}
```

### Storage & Database
```json
{
  "@react-native-async-storage/async-storage": "^1.19.0",
  "realm": "^12.0.0"
}
```

### Firebase
```json
{
  "@react-native-firebase/app": "^18.0.0",
  "@react-native-firebase/messaging": "^18.0.0",
  "react-native-push-notification": "^8.1.0"
}
```

### Utilities
```json
{
  "moment": "^2.29.0",
  "lodash": "^4.17.0",
  "dayjs": "^1.11.0"
}
```

---

## 🗺️ Your Backend API Integration Points

Based on your existing backend code at `/backend/src`:

### Authentication Service
```typescript
// Uses: /api/auth/login
// Your backend location: controllers/authController.ts

export const login = async (email: string, password: string) => {
  const response = await axios.post(`${BACKEND_URL}/api/auth/login`, {
    email,
    password
  });
  return response.data; // { token, user }
};
```

### Location Service
```typescript
// Uses: /api/dashboard/location
// Your backend location: controllers/dashboardController.ts

export const getCurrentLocation = async () => {
  const response = await axios.get(`${BACKEND_URL}/api/dashboard/location`);
  return response.data; // { device_id, latitude, longitude, ... }
};

export const getLocationHistory = async (deviceId: string, startDate: string, endDate: string) => {
  const response = await axios.get(
    `${BACKEND_URL}/api/location/history/${deviceId}`,
    { params: { startDate, endDate } }
  );
  return response.data;
};
```

### Socket.io Real-time
```typescript
// Your backend location: app.ts
// Events emitted:

socket.on('device:location-update', (data) => {
  // { device_id, latitude, longitude, timestamp, ... }
});

socket.on('device:status-update', (data) => {
  // { device_id, battery, isOnline, ... }
});

socket.on('alert:emergency', (data) => {
  // { device_id, event_type, triggered_by, ... }
});
```

---

## 🎯 Implementation Roadmap

### Phase 1: Foundation (Nov 24-30) - 6 Days
**Goal:** Minimum viable product - login + map with live location

**Day 1-2: Setup**
- Create React Native project
- Install all dependencies
- Configure Firebase
- Configure Mapbox
- Setup folder structure
- Create `.env` file

**Day 3: Authentication**
- Create login screen UI
- Implement login form validation
- Connect to backend `/api/auth/login`
- Store token in AsyncStorage
- Implement token refresh

**Day 4: Map & Real-time**
- Create map screen
- Render Mapbox GL map
- Setup Socket.io connection
- Listen to location updates
- Add marker for device location
- Animate marker on updates

**Day 5: Status Display**
- Create status card component
- Display battery level
- Display online/offline status
- Display last update time
- Display user info (name, serial)

**Day 6: Testing & Polish**
- Test on Android device
- Fix layout issues
- Test Socket.io connection
- Test location updates
- Demo-ready version

**Deliverable:** Working demo by Nov 30

---

### Phase 2: Features (Dec 1-14) - 14 Days
**Goal:** Add all MVP features, stabilize, reach beta

**Week 2:**
- Trip history screen + API
- Emergency button + SOS logic
- Alerts & notifications screen
- Settings screen
- Pull-to-refresh on all screens
- Dark mode support
- Local caching (AsyncStorage/Realm)

**Deliverable:** Beta version Dec 15

---

### Phase 3: Release (Dec 16-30) - 15 Days
**Goal:** Polish, test, optimize, release

- Bug fixes (accumulated from testing)
- Performance optimization
- Real device testing (your phone)
- User experience improvements
- APK build and signing
- Documentation
- Release ready

**Deliverable:** Production version Dec 30

---

## 💻 File Structure

```
gabaylakad-app/
└── mobile/
    ├── src/
    │   ├── screens/
    │   │   ├── SplashScreen.tsx
    │   │   ├── LoginScreen.tsx
    │   │   ├── MapScreen.tsx
    │   │   ├── HistoryScreen.tsx
    │   │   ├── AlertsScreen.tsx
    │   │   └── SettingsScreen.tsx
    │   ├── components/
    │   │   ├── MapView.tsx
    │   │   ├── DeviceCard.tsx
    │   │   ├── StatusBadge.tsx
    │   │   ├── SOSButton.tsx
    │   │   ├── TripCard.tsx
    │   │   ├── Header.tsx
    │   │   └── Loading.tsx
    │   ├── services/
    │   │   ├── api.ts          # Axios instance + endpoints
    │   │   ├── socket.ts       # Socket.io connection
    │   │   ├── location.ts     # GPS location service
    │   │   ├── firebase.ts     # Firebase setup
    │   │   ├── storage.ts      # AsyncStorage helpers
    │   │   └── realm.ts        # Realm database setup
    │   ├── store/
    │   │   ├── authStore.ts    # Login, logout, token
    │   │   ├── deviceStore.ts  # Device info, status
    │   │   ├── locationStore.ts # Location data
    │   │   ├── historyStore.ts # Trip history
    │   │   └── notificationStore.ts
    │   ├── utils/
    │   │   ├── constants.ts    # Colors, sizes, etc
    │   │   ├── formatters.ts   # Date, distance formatting
    │   │   ├── validators.ts   # Form validation
    │   │   └── helpers.ts      # Utility functions
    │   ├── types/
    │   │   └── index.ts        # TypeScript interfaces
    │   ├── config/
    │   │   ├── colors.ts
    │   │   ├── typography.ts
    │   │   ├── mapbox.ts
    │   │   └── firebase.ts
    │   ├── navigation/
    │   │   ├── RootNavigator.tsx
    │   │   ├── AuthNavigator.tsx
    │   │   └── MainNavigator.tsx
    │   └── App.tsx             # Root component
    ├── android/                # Native Android code
    ├── .env                    # Environment variables
    ├── .env.example
    ├── app.json
    ├── tsconfig.json
    ├── package.json
    ├── index.js
    └── README.md
```

---

## 🔄 Data Flow Diagram

```
┌─────────────────────────────────────┐
│         User's Android Phone        │
├─────────────────────────────────────┤
│  React Native App                   │
│  ├─ Login Screen                    │
│  ├─ Map Screen (Main)               │
│  ├─ History Screen                  │
│  ├─ Alerts Screen                   │
│  └─ Settings Screen                 │
└─────────────────────────────────────┘
           ↓ HTTP ↓ Socket.io
┌─────────────────────────────────────┐
│      Your Backend (Node.js)         │
│   http://localhost:5000             │
├─────────────────────────────────────┤
│  Express Server                     │
│  ├─ /api/auth/login                │
│  ├─ /api/dashboard/location        │
│  ├─ /api/location/history/:id      │
│  └─ Socket.io (real-time)          │
└─────────────────────────────────────┘
           ↓ MySQL Query
┌─────────────────────────────────────┐
│        MySQL Database               │
│   gabay_db                          │
├─────────────────────────────────────┤
│  Tables:                            │
│  ├─ user (login info)              │
│  ├─ device (smart cane info)       │
│  ├─ location_log (GPS data)        │
│  ├─ battery_status                 │
│  ├─ emergency_log                  │
│  ├─ activity_log                   │
│  └─ alert                          │
└─────────────────────────────────────┘
```

---

## 🔑 Key Implementation Details

### Authentication Flow
```typescript
1. User enters email/password
2. POST /api/auth/login
3. Backend validates, returns JWT token
4. Store token in AsyncStorage (secure)
5. Use token in all subsequent requests (header: Authorization: Bearer TOKEN)
6. On app open, restore token from AsyncStorage
7. Validate token with backend
8. If valid, go to home screen
9. If invalid, go to login screen
```

### Real-time Location Flow
```typescript
1. Socket.io connects to backend
2. Backend listens for location updates
3. When device location updates, broadcast via Socket.io
4. Mobile app receives 'device:location-update' event
5. Update marker on map
6. Animate marker movement
7. Update status display (last update time)
```

### Notification Flow
```typescript
1. Firebase Cloud Messaging initialized
2. Register device with FCM token
3. Backend sends notification via Firebase
4. Mobile app receives notification
5. Show local notification
6. User taps notification → Open app → Show relevant screen
```

---

## 🧪 Testing Strategy

### Manual Testing
- Test on your Android phone
- Test with network on/off
- Test with GPS on/off
- Test with low battery
- Test force close + restart
- Test socket.io reconnection

### Scenarios to Test
- [ ] Login screen validation (empty fields, invalid email)
- [ ] Login with wrong password
- [ ] Map loads and displays
- [ ] Marker updates in real-time
- [ ] Status card shows correct info
- [ ] Emergency button works
- [ ] Trip history loads
- [ ] Notifications received
- [ ] Offline mode works
- [ ] Settings save preferences

---

## ⚡ Performance Tips

1. **Map Rendering**
   - Use MapboxGL built-in clustering
   - Optimize marker updates with React.memo
   - Throttle location updates

2. **API Calls**
   - Use axios interceptors for auth
   - Cache trip history locally
   - Implement request timeout

3. **Battery Usage**
   - Background location only when needed
   - Stop socket.io when app backgrounded
   - Optimize notification frequency

4. **Memory**
   - Clear old location history
   - Use React.memo for heavy components
   - Unsubscribe from Socket.io events on cleanup

---

## 📚 Learning Resources

**React Native Essentials:**
- https://reactnative.dev/docs/getting-started
- https://reactnative.dev/docs/components-and-apis

**Navigation:**
- https://reactnavigation.org/

**Mapbox GL:**
- https://docs.mapbox.com/android-sdk/

**Socket.io Client:**
- https://socket.io/docs/v4/socket-io-client-api/

**Firebase (React Native):**
- https://rnfirebase.io/

**TypeScript:**
- https://www.typescriptlang.org/docs/

---

## 🎓 Learning Path for You

**Week 1:** React Native basics
- Components, styling, navigation
- State management with Zustand
- Basic API calls with Axios

**Week 2:** Integration
- Maps integration
- Real-time Socket.io
- Local storage & caching

**Week 3:** Features
- Advanced components
- Error handling
- Performance optimization

**Week 4:** Polish
- Testing & debugging
- UI/UX improvements
- Release preparation

---

## 🚀 Next Immediate Steps

1. **Verify Node.js installed**
   ```bash
   node --version
   ```

2. **Install React Native CLI**
   ```bash
   npm install -g react-native-cli
   ```

3. **Verify Android setup**
   ```bash
   react-native doctor
   ```

4. **Create project**
   ```bash
   cd "c:\Users\RYZEN 7\animal-1\gabaylakad-app"
   npx react-native init mobile --template react-native-template-typescript
   cd mobile
   ```

5. **Test build**
   ```bash
   npm start
   # In another terminal:
   react-native run-android
   ```

---

## 📞 Getting Help

**If you get stuck:**
1. Check `REACT_NATIVE_SETUP.md` for detailed setup steps
2. Check `REACT_NATIVE_PROJECT_SPEC.md` for design details
3. Check `REACT_NATIVE_CHECKLIST.md` for step-by-step
4. Check React Native docs: https://reactnative.dev
5. Ask your AI assistant (me!) for help

---

**You're ready to build! Let's create something amazing! 🚀**

*Last Updated: Nov 24, 2025*
