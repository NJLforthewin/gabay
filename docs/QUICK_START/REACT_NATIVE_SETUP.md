# React Native Mobile App Setup Guide

## 🚀 Installation Requirements

### Step 1: Install Node.js & npm
**Download from:** https://nodejs.org (LTS version)

Verify installation:
```bash
node --version
npm --version
```

### Step 2: Install React Native CLI
```bash
npm install -g react-native-cli
npm install -g @react-native-community/cli
```

Verify:
```bash
react-native --version
```

### Step 3: Install Android Studio
1. Download from https://developer.android.com/studio
2. Install Android SDK (API 34+)
3. Install Android Emulator
4. Set ANDROID_HOME environment variable:
   - Windows: `C:\Users\YourName\AppData\Local\Android\sdk`

### Step 4: Verify Setup
```bash
react-native doctor
```

Should show all green checkmarks ✓

---

## 📱 Create React Native Project

```bash
cd "c:\Users\RYZEN 7\animal-1\gabaylakad-app"
npx react-native init mobile --template react-native-template-typescript
cd mobile
```

Or use Expo (faster setup, no Android build system needed):
```bash
cd "c:\Users\RYZEN 7\animal-1\gabaylakad-app"
npx create-expo-app mobile
cd mobile
```

**We'll use standard React Native (not Expo) for better native integration**

---

## 🔑 Firebase Setup

### Step 1: Create Firebase Project
1. Go to https://firebase.google.com
2. Click "Go to console"
3. Create new project: "gabaylakad-mobile"
4. Add Android app to project
5. Package name: `com.gabaylakad.mobile`
6. SHA-1 fingerprint (generate from Android):
   ```bash
   cd mobile/android
   ./gradlew signingReport
   # Copy SHA1 from debug variant
   ```
7. Download `google-services.json`

### Step 2: Add Firebase to React Native
```bash
cd mobile
npm install @react-native-firebase/app
npm install @react-native-firebase/messaging
npm install react-native-push-notification
```

### Step 3: Place Google Services File
Copy `google-services.json` to:
```
mobile/android/app/google-services.json
```

### Step 4: Update Android Build Files

**Edit `mobile/android/build.gradle`:**
```gradle
buildscript {
  dependencies {
    classpath 'com.google.gms:google-services:4.3.15'
  }
}
```

**Edit `mobile/android/app/build.gradle`:**
```gradle
apply plugin: 'com.google.gms.google-services'

dependencies {
  implementation 'com.google.firebase:firebase-messaging'
}
```

---

## 🗺️ Mapbox Setup

### Step 1: Get Mapbox Token
1. Go to https://account.mapbox.com
2. Create account (FREE tier)
3. Create access token in API tokens section
4. Copy token

### Step 2: Add to React Native
```bash
npm install @react-native-mapbox-gl/maps
npm install react-native-config
```

### Step 3: Configure Mapbox Token

**Create `mobile/.env`:**
```env
MAPBOX_ACCESS_TOKEN=your_mapbox_token_here
BACKEND_URL=http://localhost:5000
```

**Edit `mobile/android/app/build.gradle`:**
```gradle
android {
  defaultConfig {
    resValue "string", "mapbox_access_token", "YOUR_TOKEN_HERE"
  }
}
```

**Or in code (`mobile/src/config/mapbox.ts`):**
```typescript
import MapboxGL from '@react-native-mapbox-gl/maps';
import { MAPBOX_ACCESS_TOKEN } from '@env';

MapboxGL.setAccessToken(MAPBOX_ACCESS_TOKEN);
```

---

## 📦 Core Dependencies to Add

```bash
cd mobile

# Navigation
npm install @react-navigation/native @react-navigation/bottom-tabs @react-navigation/stack
npm install react-native-screens react-native-safe-area-context react-native-gesture-handler react-native-reanimated

# API & Real-time
npm install axios socket.io-client

# Maps & Location
npm install @react-native-mapbox-gl/maps react-native-geolocation-service react-native-permissions

# State Management
npm install zustand jotai recoil
# OR Redux
npm install @reduxjs/toolkit react-redux

# Local Storage
npm install @react-native-async-storage/async-storage
npm install realm  # Better alternative

# UI Components
npm install react-native-paper native-base
# OR
npm install ui-kitten @eva-design/eva

# Environment Variables
npm install react-native-config

# Notifications
npm install @react-native-firebase/messaging react-native-push-notification

# Utilities
npm install moment dayjs lodash

# Type Safety
npm install --save-dev @types/react-native
```

---

## 📁 Project Structure

```
mobile/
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
│   │   └── TripCard.tsx
│   ├── services/
│   │   ├── api.ts
│   │   ├── socket.ts
│   │   ├── location.ts
│   │   ├── firebase.ts
│   │   └── storage.ts
│   ├── store/
│   │   ├── authStore.ts
│   │   ├── deviceStore.ts
│   │   ├── locationStore.ts
│   │   └── notificationStore.ts
│   ├── utils/
│   │   ├── constants.ts
│   │   ├── helpers.ts
│   │   └── formatters.ts
│   ├── types/
│   │   └── index.ts
│   ├── config/
│   │   ├── colors.ts
│   │   ├── typography.ts
│   │   └── mapbox.ts
│   ├── navigation/
│   │   ├── RootNavigator.tsx
│   │   └── AuthNavigator.tsx
│   └── App.tsx
├── android/
├── ios/ (we'll skip this)
├── .env
├── .env.example
├── package.json
└── app.json
```

---

## 🛠️ Configuration Files

### `mobile/.env.example`
```env
MAPBOX_ACCESS_TOKEN=
BACKEND_URL=http://192.168.1.100:5000
FIREBASE_PROJECT_ID=gabaylakad-mobile
```

### `mobile/app.json`
```json
{
  "name": "Gabaylakad",
  "displayName": "Gabaylakad Smart Cane",
  "version": "0.1.0",
  "slug": "gabaylakad-mobile",
  "scheme": "gabaylakad",
  "privacy": "unlisted",
  "icon": "./assets/icon.png",
  "splash": {
    "image": "./assets/splash.png",
    "backgroundColor": "#007AFF"
  },
  "android": {
    "package": "com.gabaylakad.mobile",
    "versionCode": 1,
    "permissions": [
      "ACCESS_FINE_LOCATION",
      "ACCESS_COARSE_LOCATION",
      "INTERNET",
      "POST_NOTIFICATIONS"
    ]
  }
}
```

---

## 📝 Key Service Files

### `src/services/api.ts`
```typescript
import axios from 'axios';
import { BACKEND_URL } from '@env';

const api = axios.create({
  baseURL: BACKEND_URL || 'http://localhost:5000',
  timeout: 10000,
});

export const login = (email: string, password: string) =>
  api.post('/api/auth/login', { email, password });

export const getLocation = (deviceId: string) =>
  api.get(`/api/dashboard/location?device_id=${deviceId}`);

export const getLocationHistory = (deviceId: string, startDate: string, endDate: string) =>
  api.get(`/api/location/history/${deviceId}?startDate=${startDate}&endDate=${endDate}`);

export default api;
```

### `src/services/socket.ts`
```typescript
import io from 'socket.io-client';
import { BACKEND_URL } from '@env';

let socket: any = null;

export const connectSocket = (token: string) => {
  socket = io(BACKEND_URL || 'http://localhost:5000', {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });

  socket.on('device:location-update', (data) => {
    console.log('Location update:', data);
  });

  socket.on('alert:emergency', (data) => {
    console.log('Emergency alert:', data);
  });

  return socket;
};

export const disconnectSocket = () => {
  socket?.disconnect();
};

export const on = (event: string, callback: Function) => {
  socket?.on(event, callback);
};

export const emit = (event: string, data: any) => {
  socket?.emit(event, data);
};
```

### `src/store/authStore.ts` (using Zustand)
```typescript
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AuthStore {
  token: string | null;
  user: any | null;
  setAuth: (token: string, user: any) => void;
  logout: () => void;
  restoreToken: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set) => ({
  token: null,
  user: null,

  setAuth: async (token, user) => {
    await AsyncStorage.setItem('token', token);
    await AsyncStorage.setItem('user', JSON.stringify(user));
    set({ token, user });
  },

  logout: async () => {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
    set({ token: null, user: null });
  },

  restoreToken: async () => {
    const token = await AsyncStorage.getItem('token');
    const user = await AsyncStorage.getItem('user');
    if (token && user) {
      set({ token, user: JSON.parse(user) });
    }
  },
}));
```

---

## 🧪 Test on Android Device/Emulator

### Start Android Emulator
```bash
# List available emulators
emulator -list-avds

# Start emulator
emulator -avd <emulator_name>
```

### Build and Run
```bash
cd mobile

# First build
npm run android

# Development with hot reload
npm start
# Then press 'a' for android

# Or directly
react-native run-android
```

### Debug on Real Device
```bash
# Enable USB debugging on phone
# Connect phone via USB
adb devices  # Verify device is recognized

react-native run-android
```

---

## 📱 APK Build for Distribution

### Development APK
```bash
cd mobile/android
./gradlew assembleDebug
# Output: mobile/android/app/build/outputs/apk/debug/app-debug.apk
```

### Release APK (for distribution)
```bash
# Generate keystore (one time only)
keytool -genkey -v -keystore my-release-key.keystore -keyalg RSA -keysize 2048 -validity 10000 -alias my-key-alias

# Build release APK
cd mobile/android
./gradlew assembleRelease
# Output: mobile/android/app/build/outputs/apk/release/app-release.apk
```

---

## 🔧 Troubleshooting

### "Metro bundler not starting"
```bash
npm start -- --reset-cache
```

### "Android SDK not found"
```bash
# Set ANDROID_HOME in environment variables
# Windows: C:\Users\YourName\AppData\Local\Android\sdk
```

### "Port 8081 already in use"
```bash
# Kill the process on port 8081
netstat -ano | findstr :8081
taskkill /PID <PID> /F

# Or use different port
npm start -- --port 8082
```

### "Gradle build fails"
```bash
cd mobile
npm run clean  # Custom script, or:
rm -rf android/.gradle android/build
npm install
react-native run-android
```

---

## 📅 Development Timeline

### Week 1 (Nov 24-30): Foundation
- ✅ Project setup & dependencies
- ✅ Auth screens (login/logout)
- ✅ Backend API integration
- ✅ Socket.io connection
- ✅ Basic navigation

### Week 2 (Dec 1-7): Core Features
- ✅ Mapbox integration
- ✅ Real-time location tracking
- ✅ Device status display
- ✅ Emergency button

### Week 3 (Dec 8-14): Advanced Features
- ✅ Trip history
- ✅ Offline support (AsyncStorage/Realm)
- ✅ Firebase notifications
- ✅ Dark mode support

### Week 4 (Dec 15-30): Polish & Release
- ✅ Bug fixes
- ✅ Performance optimization
- ✅ Testing on real device
- ✅ Build APK for distribution

---

## 📞 Useful Commands

```bash
# Clean everything
react-native doctor
npm run clean

# Check connected devices
adb devices

# View logs
adb logcat | grep React
react-native log-android

# Install specific APK on device
adb install -r app-debug.apk

# Start Metro bundler only
npm start

# Start dev with hot reload
react-native start

# Build and run
react-native run-android

# Rebuild native modules
cd mobile && npm install && react-native run-android
```

---

## 🚀 Next Steps

1. **Install Node.js** if not already installed
2. **Run `react-native doctor`** to verify setup
3. **Create project** using command above
4. **Setup Firebase** following the guide
5. **Setup Mapbox** following the guide
6. **Start coding** - I'll provide the full scaffolding!

Let me know when you've completed steps 1-3, and I'll provide all the boilerplate code!
