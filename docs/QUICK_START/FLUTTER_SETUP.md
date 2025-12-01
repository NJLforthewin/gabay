# Flutter Mobile App Setup Guide

## 🚀 Installation Requirements

### Step 1: Install Flutter SDK
**Download from:** https://flutter.dev/docs/get-started/install/windows

1. Download Flutter SDK (Windows ZIP file)
2. Extract to: `C:\flutter` (or any path without spaces)
3. Add to PATH:
   - Open Environment Variables (Windows key + "environment")
   - Add `C:\flutter\bin` to PATH
   - Also add `C:\flutter\bin\cache\dart-sdk\bin` to PATH


4. Verify installation:
```bash
flutter doctor
```


### Step 2: Install Android Studio or Android SDK
- Download Android Studio from https://developer.android.com/studio
- Or just install Android SDK command-line tools
- Install SDK Platform API 34 (or higher)
- Install Android Emulator

### Step 3: Accept Android Licenses
```bash
flutter doctor --android-licenses
```

### Step 4: Verify Setup
```bash
flutter doctor
```
Should show all green checkmarks ✓

---

## 📱 Create Flutter Project

```bash
cd c:\Users\RYZEN\ 7\animal-1\gabaylakad-app
flutter create --org com.gabaylakad mobile
cd mobile
```

---

## 🔑 Firebase Setup

### Step 1: Create Firebase Project
1. Go to https://firebase.google.com
2. Click "Go to console"
3. Create new project: "gabaylakad-mobile"
4. Add Android app to project
5. Package name: `com.gabaylakad.mobile`
6. Download `google-services.json`

### Step 2: Add Firebase to Flutter
```bash
cd mobile
flutter pub add firebase_core firebase_messaging
```

### Step 3: Place Google Services File
Copy `google-services.json` to:
```
mobile/android/app/google-services.json
```

### Step 4: Update Android Gradle
Edit `mobile/android/build.gradle`:
```gradle
dependencies {
    classpath 'com.google.gms:google-services:4.3.15'
}
```

Edit `mobile/android/app/build.gradle`:
```gradle
apply plugin: 'com.google.gms.google-services'
```

---

## 🗺️ Mapbox Setup

### Step 1: Get Mapbox Token
1. Go to https://account.mapbox.com
2. Create account (FREE)
3. Create access token
4. Copy token

### Step 2: Add to Flutter
```bash
flutter pub add mapbox_gl
```

Edit `mobile/android/app/build.gradle`:
```gradle
android {
    ...
    defaultConfig {
        ...
        manifestPlaceholders = [MAPBOX_ACCESS_TOKEN: "YOUR_TOKEN_HERE"]
    }
}
```

Edit `mobile/android/AndroidManifest.xml` (add in `<application>`):
```xml
<meta-data
    android:name="com.mapbox.maps.accessToken"
    android:value="YOUR_TOKEN_HERE" />
```

---

## 📦 Dependencies to Add

```bash
# API & Real-time
flutter pub add http socket_io_client

# Maps & Location
flutter pub add mapbox_gl location geolocator

# State Management
flutter pub add riverpod flutter_riverpod

# Local Storage
flutter pub add isar isar_flutter_libs
flutter pub add -d isar_generator build_runner

# UI & Navigation
flutter pub add go_router

# Utilities
flutter pub add intl get_it

# Environment variables
flutter pub add flutter_dotenv
```

---

## 📄 Environment Configuration

Create `mobile/.env`:
```env
BACKEND_URL=http://localhost:5000
MAPBOX_TOKEN=your_mapbox_token_here
FIREBASE_PROJECT_ID=gabaylakad-mobile
```

Create `mobile/lib/config/config.dart`:
```dart
import 'package:flutter_dotenv/flutter_dotenv.dart';

class Config {
  static final String backendUrl = dotenv.env['BACKEND_URL'] ?? 'http://localhost:5000';
  static final String mapboxToken = dotenv.env['MAPBOX_TOKEN'] ?? '';
  static final String firebaseProjectId = dotenv.env['FIREBASE_PROJECT_ID'] ?? '';
}
```

---

## 🧪 Test on Android Device/Emulator

```bash
# Start emulator first, then:
flutter run

# Or specific device:
flutter run -d emulator-5554
```

---

## 📅 Development Timeline

### Week 1 (Nov 24-30): Foundation
- ✅ Project setup & dependencies
- ✅ Auth screens (login/logout)
- ✅ Backend API integration
- ✅ Basic navigation

### Week 2 (Dec 1-7): Core Features
- ✅ Mapbox integration
- ✅ Real-time location tracking (Socket.io)
- ✅ Device status display
- ✅ Emergency button

### Week 3 (Dec 8-14): Advanced Features
- ✅ Trip history
- ✅ Offline support (Isar)
- ✅ Firebase notifications
- ✅ Dark mode support

### Week 4 (Dec 15-30): Polish & Release
- ✅ Bug fixes
- ✅ Performance optimization
- ✅ Testing on real device
- ✅ Build APK for distribution

---

## ⚠️ Common Issues

### "flutter: command not found"
- Make sure you added Flutter to PATH
- Restart terminal/IDE after adding to PATH

### "Android SDK not found"
- Run `flutter doctor -v` to see exact location
- Set ANDROID_HOME environment variable

### "Gradle build fails"
- Delete `android/.gradle` folder
- Run `flutter clean`
- Try `flutter pub get` again

### "Mapbox token error"
- Verify token in `build.gradle`
- Check `AndroidManifest.xml` has the meta-data
- Verify public scopes enabled in Mapbox console

---

## 📝 Next Steps

1. **Install Flutter** (follow steps above)
2. **Run `flutter doctor`** (should be all green)
3. **Create the project** (command above)
4. **Setup Firebase** (follow steps above)
5. **Setup Mapbox** (follow steps above)
6. **Start coding!** (I'll help with the app structure)

Let me know when you've completed Step 1-3, and I'll provide the full app scaffolding!
