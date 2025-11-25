# React Native Mobile App - Quick Start Checklist

## ✅ Pre-Setup Checklist

### Install Prerequisites
- [ ] **Node.js** - Download from https://nodejs.org (LTS version)
  ```bash
  node --version  # Should be v18+ or v20+
  npm --version   # Should be v9+
  ```

- [ ] **Android Studio** - Download from https://developer.android.com/studio
  - [ ] Install Android SDK API 34+
  - [ ] Install Android Emulator
  - [ ] Set ANDROID_HOME environment variable
    - Windows: `C:\Users\YourName\AppData\Local\Android\sdk`

- [ ] **Verify Setup**
  ```bash
  react-native doctor
  ```

---

## 🎯 Step-by-Step Setup (Nov 24)

### Step 1: Create React Native Project
```bash
cd "c:\Users\RYZEN 7\animal-1\gabaylakad-app"
npx react-native init mobile --template react-native-template-typescript
cd mobile
```
**Time:** 5-10 minutes

### Step 2: Install Core Dependencies
```bash
npm install @react-navigation/native @react-navigation/bottom-tabs
npm install react-native-screens react-native-safe-area-context
npm install socket.io-client axios zustand
npm install @react-native-async-storage/async-storage
npm install react-native-config
```
**Time:** 10 minutes

### Step 3: Firebase Setup
```bash
npm install @react-native-firebase/app @react-native-firebase/messaging
```

**Then manually:**
1. Create Firebase project at https://firebase.google.com
2. Add Android app
3. Download `google-services.json`
4. Place in `mobile/android/app/google-services.json`
5. Update `android/build.gradle` and `android/app/build.gradle`

**Time:** 15-20 minutes

### Step 4: Mapbox Setup
```bash
npm install @react-native-mapbox-gl/maps
```

**Then:**
1. Get token from https://account.mapbox.com
2. Create `.env` file in mobile folder:
   ```env
   MAPBOX_ACCESS_TOKEN=your_token_here
   BACKEND_URL=http://localhost:5000
   ```
3. Update `android/app/build.gradle` with token

**Time:** 10 minutes

### Step 5: Additional Dependencies
```bash
npm install react-native-geolocation-service react-native-permissions
npm install realm moment lodash
npm install react-native-paper
npm install --save-dev @types/react-native
```
**Time:** 5 minutes

### Step 6: First Test Run
```bash
# Start emulator first, then:
npm start

# In another terminal:
react-native run-android
```
**Time:** 5-10 minutes (first build takes longer)

---

## 📁 Project Structure Setup (Nov 25)

```bash
mkdir -p src/{screens,components,services,store,utils,types,config,navigation}
```

This creates the folder structure for your components.

---

## 🔐 Environment Variables

Create `mobile/.env`:
```env
MAPBOX_ACCESS_TOKEN=your_mapbox_token
BACKEND_URL=http://192.168.1.X:5000  # Replace with your backend IP
FIREBASE_PROJECT_ID=gabaylakad-mobile
```

---

## 📝 Configuration Files Needed

### `mobile/.gitignore` (add to existing)
```
.env
.env.local
google-services.json
```

### `mobile/app.json`
```json
{
  "name": "Gabaylakad",
  "displayName": "Gabaylakad Smart Cane",
  "version": "0.1.0",
  "slug": "gabaylakad-mobile",
  "android": {
    "package": "com.gabaylakad.mobile",
    "versionCode": 1
  }
}
```

---

## 🧪 Testing Your Setup

```bash
# Test Metro bundler
npm start

# In another terminal, test building for Android
react-native run-android

# If on physical device, verify connection:
adb devices

# View logs
react-native log-android
```

---

## ⚠️ Common Issues & Fixes

| Issue | Solution |
|-------|----------|
| "react-native: command not found" | Run `npm install -g react-native-cli` |
| "Android SDK not found" | Set ANDROID_HOME environment variable |
| "Port 8081 in use" | Run `npm start -- --port 8082` |
| "Gradle build fails" | Run `npm run clean` then try again |
| "Mapbox token error" | Verify token in `.env` and `build.gradle` |
| "Firebase not working" | Check `google-services.json` is in `android/app/` |

---

## 📅 Weekly Goals

### Week 1: Nov 24-30
- [x] Prerequisites installed & verified
- [ ] React Native project created
- [ ] Dependencies installed
- [ ] Firebase configured
- [ ] Mapbox token configured
- [ ] First successful build
- [ ] Login screen designed
- [ ] Backend API integration started

### Week 2: Dec 1-7
- [ ] Login functionality working
- [ ] Map screen with marker
- [ ] Socket.io real-time location updates
- [ ] Device status display
- [ ] Navigation between screens

### Week 3: Dec 8-14
- [ ] Trip history screen
- [ ] Alerts & notifications
- [ ] Settings screen
- [ ] Local caching (Realm)
- [ ] Bug fixes & optimization

### Week 4: Dec 15-30
- [ ] Polish & refinements
- [ ] Real device testing
- [ ] APK build
- [ ] Final testing
- [ ] Release ready

---

## 🚀 Quick Commands Reference

```bash
# Development
npm start                    # Start Metro bundler
react-native run-android     # Build and run

# Debugging
react-native log-android    # View logs
adb devices                 # List connected devices
adb logcat                  # Full Android logs

# Building
react-native build-android  # Build APK
npm run clean              # Clean build cache

# Utilities
react-native doctor        # Check setup
npm install               # Install dependencies
npm update                # Update dependencies
```

---

## 📞 Helpful Resources

**Documentation:**
- React Native: https://reactnative.dev
- Mapbox GL for RN: https://docs.mapbox.com/android-sdk/
- Firebase RN: https://rnfirebase.io
- Socket.io: https://socket.io/docs/v4/socket-io-client-api/

**Setup Guides:**
- Full Setup Guide: `docs/QUICK_START/REACT_NATIVE_SETUP.md`
- Project Spec: `docs/MOBILE_DEVELOPMENT/REACT_NATIVE_PROJECT_SPEC.md`

**Support:**
- React Native Issues: https://github.com/facebook/react-native/issues
- Mapbox Support: https://docs.mapbox.com/help/
- Firebase Support: https://firebase.google.com/support

---

## ✨ You're Ready!

Once you complete the checklist above, you'll be ready to:
1. Start building the UI screens
2. Integrate with backend API
3. Implement real-time Socket.io updates
4. Add Firebase notifications
5. Deploy to your Android phone

**Let me know when you've completed Step 1-6 above, and I'll provide:**
- [ ] Full app boilerplate code
- [ ] Screen templates
- [ ] Service integrations
- [ ] State management setup
- [ ] Navigation configuration
- [ ] API service implementation

Ready to get started? 🚀
