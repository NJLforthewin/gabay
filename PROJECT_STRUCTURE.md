# Gabay Lakad - Complete Project Structure Documentation

## Table of Contents
1. [Entry Points / API Routes](#entry-points--api-routes)
2. [Controllers & Business Logic](#controllers--business-logic)
3. [Database Schema](#database-schema)
4. [Real-Time Logic (Socket.io)](#real-time-logic-socketeio)
5. [Technology Stack](#technology-stack)

---

## Entry Points / API Routes

### Base URL
- **Frontend**: `https://gabaylakad.netlify.app`
- **Backend**: `https://gabay-backend.onrender.com`
- **API Base Path**: `/api`

### Authentication Routes (`/api/auth`)
| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| POST | `/api/auth/login` | ❌ | User login (email/password) |
| POST | `/api/auth/logout` | ✅ | User logout |
| POST | `/api/auth/refresh-token` | ❌ | Refresh JWT token |
| POST | `/api/auth/register` | ❌ | User registration |
| POST | `/api/auth/verify-email` | ❌ | Verify email with code |
| POST | `/api/auth/forgot-password` | ❌ | Request password reset |
| POST | `/api/auth/reset-password` | ❌ | Reset password with token |

**Route File**: `backend/src/routes/authRoutes.ts`

---

### Location Routes (`/api/location`)
| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| POST | `/api/location` | ✅ | Create new location record |
| GET | `/api/location/:device_id` | ✅ | Get latest location for device |
| GET | `/api/location/:device_id/history` | ✅ | Get location history |
| PUT | `/api/location/:log_id` | ✅ | Update location record |
| DELETE | `/api/location/:log_id` | ✅ | Delete location record |

**Route File**: `backend/src/routes/locationRoutes.ts`

**Request Body for POST /api/location:**
```json
{
  "device_id": 1,
  "serial_number": "ABC123",
  "latitude": 10.3157,
  "longitude": 123.8854,
  "altitude": 10.5,
  "speed": 2.5,
  "heading": 45.0,
  "accuracy": 5.0,
  "signal_strength": -80,
  "street_name": "Main St",
  "city_name": "Manila",
  "place_name": "Plaza",
  "context_tag": "Walking",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

### Device Routes (`/api/device`)
| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| POST | `/api/device` | ✅ | Create new device |
| GET | `/api/device` | ✅ | Get all user devices |
| GET | `/api/device/:device_id` | ✅ | Get specific device |
| PUT | `/api/device/:device_id` | ✅ | Update device |
| DELETE | `/api/device/:device_id` | ✅ | Delete device |
| GET | `/api/device/:device_id/status` | ✅ | Get device status |

**Route File**: `backend/src/routes/deviceRoutes.ts`

**Request Body for POST /api/device:**
```json
{
  "serial_number": "ABC123XYZ"
}
```

---

### Battery Status Routes (`/api/battery`)
| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| POST | `/api/battery` | ✅ | Log battery level |
| GET | `/api/battery/:device_id` | ✅ | Get latest battery status |
| GET | `/api/battery/:device_id/history` | ✅ | Get battery history |

**Route File**: `backend/src/routes/batteryRoutes.ts`

**Request Body for POST /api/battery:**
```json
{
  "device_id": 1,
  "battery_level": 85.5,
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

### Water Detector Routes (`/api/water`)
| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| POST | `/api/water` | ✅ | Log water detection |
| GET | `/api/water/:device_id` | ✅ | Get latest water status |
| GET | `/api/water/:device_id/history` | ✅ | Get water detection history |
| PUT | `/api/water/:device_id/sensitivity` | ✅ | Update sensitivity level |

**Route File**: `backend/src/routes/waterRoutes.ts`

**Request Body for POST /api/water:**
```json
{
  "device_id": 1,
  "detected": true,
  "sensor_value": 750,
  "sensitivity_level": 500,
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

### Night Reflector Routes (`/api/reflector`)
| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| POST | `/api/reflector` | ✅ | Log reflector status |
| GET | `/api/reflector/:device_id` | ✅ | Get latest reflector status |
| GET | `/api/reflector/:device_id/history` | ✅ | Get reflector history |
| PUT | `/api/reflector/:device_id` | ✅ | Toggle reflector on/off |

**Route File**: `backend/src/routes/reflectorRoutes.ts`

**Request Body for POST /api/reflector:**
```json
{
  "device_id": 1,
  "status": "on",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

### Sensor Log Routes (`/api/sensor`)
| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| POST | `/api/sensor` | ✅ | Log sensor data |
| GET | `/api/sensor/:device_id/:sensor_type` | ✅ | Get sensor readings |
| GET | `/api/sensor/:device_id/all` | ✅ | Get all sensor data |

**Route File**: `backend/src/routes/sensorRoutes.ts`

**Request Body for POST /api/sensor:**
```json
{
  "device_id": 1,
  "sensor_type": "temperature",
  "sensor_value": 28.5,
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

### Alert Routes (`/api/alert`)
| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| POST | `/api/alert` | ✅ | Create alert |
| GET | `/api/alert/:device_id` | ✅ | Get device alerts |
| GET | `/api/alert` | ✅ | Get all alerts |
| PUT | `/api/alert/:alert_id` | ✅ | Update alert status |
| DELETE | `/api/alert/:alert_id` | ✅ | Delete alert |

**Route File**: `backend/src/routes/alertRoutes.ts`

**Request Body for POST /api/alert:**
```json
{
  "device_id": 1,
  "alert_type": "low_battery",
  "alert_description": "Battery level below 20%",
  "trigger_type": "automatic",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

### Activity Log Routes (`/api/activity`)
| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| POST | `/api/activity` | ✅ | Log activity |
| GET | `/api/activity/:device_id` | ✅ | Get device activities |

**Route File**: `backend/src/routes/activityRoutes.ts`

**Request Body for POST /api/activity:**
```json
{
  "device_id": 1,
  "event_type": "sos_pressed",
  "payload": {
    "button_id": "SOS",
    "duration_ms": 500
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

### Dashboard Routes (`/api/dashboard`)
| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| GET | `/api/dashboard` | ✅ | Get dashboard data |
| GET | `/api/dashboard/summary` | ✅ | Get summary statistics |

**Route File**: `backend/src/routes/dashboardRoutes.ts`

---

### Main/Profile Routes (`/api`)
| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| GET | `/api/profile` | ✅ | Get current user profile |
| PUT | `/api/profile` | ✅ | Update user profile |
| POST | `/api/profile/change-password` | ✅ | Change password |

**Route File**: `backend/src/routes/mainRoutes.ts`

---

### History Routes (`/api/history`)
| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| GET | `/api/history/location` | ✅ | Get location history |
| GET | `/api/history/activity` | ✅ | Get activity history |
| GET | `/api/history/alerts` | ✅ | Get alert history |

**Route File**: `backend/src/routes/historyRoutes.ts`

---

### Legal Routes (`/api/legal`)
| Method | Endpoint | Auth Required | Description |
|--------|----------|---------------|-------------|
| GET | `/api/legal/terms` | ❌ | Get terms of service |
| GET | `/api/legal/privacy` | ❌ | Get privacy policy |
| POST | `/api/legal/accept` | ✅ | Accept terms/privacy |

**Route File**: `backend/src/routes/legalRoutes.ts`

---

## Controllers & Business Logic

### authController.ts
**Location**: `backend/src/controllers/authController.ts`

**Key Functions:**
- `login(req, res)` - Authenticates user with email/password, returns JWT tokens
- `logout(req, res)` - Invalidates refresh token
- `refreshToken(req, res)` - Issues new access token
- `register(req, res)` - Creates new user account
- `verifyEmail(req, res)` - Validates email with verification code
- `forgotPassword(req, res)` - Sends password reset link
- `resetPassword(req, res)` - Resets password with token

**Token Response Structure:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "user_id": 24,
    "email": "test@gmail.com",
    "first_name": "John",
    "last_name": "Doe"
  }
}
```

---

### locationController.ts
**Location**: `backend/src/controllers/locationController.ts`

**Key Functions:**
- `createLocation(req, res)` - Creates location_log record, performs reverse geocoding, emits socket event
- `getLatestLocation(req, res)` - Gets most recent location for device
- `getLocationHistory(req, res)` - Gets paginated location history
- `updateLocation(req, res)` - Updates existing location record
- `deleteLocation(req, res)` - Soft deletes location record

**Location Record Fields:**
```json
{
  "log_id": 1000,
  "device_id": 1,
  "serial_number": "ABC123",
  "latitude": 10.3157,
  "longitude": 123.8854,
  "altitude": 10.5,
  "speed": 2.5,
  "heading": 45.0,
  "accuracy": 5.0,
  "signal_strength": -80,
  "street_name": "Main Street",
  "barangay": "Barangay Taguig",
  "city_name": "Manila",
  "place_name": "City Center",
  "context_tag": "Walking",
  "poi_name": "Plaza Mayor",
  "poi_type": "landmark",
  "poi_distance_m": 250,
  "poi_distance_km": 0.25,
  "poi_lat": 10.3160,
  "poi_lon": 123.8860,
  "timestamp": "2024-01-15T10:30:00Z",
  "created_at": "2024-01-15T10:30:00Z"
}
```

**Reverse Geocoding Service:**
- Uses OpenStreetMap (Nominatim) API
- Converts lat/lon to street_name, city_name, place_name
- Finds nearest Point of Interest (POI) with distance calculation

---

### deviceController.ts
**Location**: `backend/src/controllers/deviceController.ts`

**Key Functions:**
- `createDevice(req, res)` - Creates new device record
- `getDevices(req, res)` - Gets all devices for user
- `getDeviceById(req, res)` - Gets specific device details
- `updateDevice(req, res)` - Updates device configuration
- `deleteDevice(req, res)` - Removes device
- `getDeviceStatus(req, res)` - Gets device_status record

**Device Record:**
```json
{
  "device_id": 1,
  "serial_number": "ABC123XYZ",
  "is_active": true,
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-15T10:30:00Z"
}
```

**Device Status Record:**
```json
{
  "device_id": 1,
  "obstacle_distance": 50.5,
  "obstacle_severity": "medium",
  "gsm_connected": true,
  "gsm_signal_strength": -80,
  "button_action": "idle",
  "vibration_pattern": 0,
  "vibration_duration": 0,
  "water_detected": false,
  "water_sensor_value": 200,
  "updated_at": "2024-01-15T10:30:00Z"
}
```

---

### batteryController.ts
**Location**: `backend/src/controllers/batteryController.ts`

**Key Functions:**
- `logBattery(req, res)` - Inserts battery_status record
- `getLatestBattery(req, res)` - Gets current battery level
- `getBatteryHistory(req, res)` - Gets historical battery readings

**Battery Status Record:**
```json
{
  "battery_id": 100,
  "device_id": 1,
  "battery_level": 85.5,
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

### waterController.ts
**Location**: `backend/src/controllers/waterController.ts`

**Key Functions:**
- `logWaterDetection(req, res)` - Records water detection event, emits socket event
- `getLatestWaterStatus(req, res)` - Gets most recent water detection
- `getWaterHistory(req, res)` - Gets detection history
- `updateSensitivity(req, res)` - Adjusts sensor sensitivity level

**Water Detection Record:**
```json
{
  "water_id": 50,
  "device_id": 1,
  "detected": true,
  "sensor_value": 750,
  "sensitivity_level": 500,
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

### reflectorController.ts
**Location**: `backend/src/controllers/reflectorController.ts`

**Key Functions:**
- `logReflectorStatus(req, res)` - Records reflector toggle event
- `getLatestReflectorStatus(req, res)` - Gets current status
- `getReflectorHistory(req, res)` - Gets status history
- `toggleReflector(req, res)` - Toggles on/off

**Reflector Status Record:**
```json
{
  "reflector_id": 75,
  "device_id": 1,
  "status": "on",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

### sensorController.ts
**Location**: `backend/src/controllers/sensorController.ts`

**Key Functions:**
- `logSensor(req, res)` - Records sensor reading
- `getSensorReadings(req, res)` - Gets readings by sensor type
- `getAllSensorData(req, res)` - Gets all sensor data for device

**Sensor Log Record:**
```json
{
  "sens_log_id": 200,
  "device_id": 1,
  "sensor_type": "temperature",
  "sensor_value": 28.5,
  "timestamp": "2024-01-15T10:30:00Z",
  "created_at": "2024-01-15T10:30:00Z"
}
```

---

### alertController.ts
**Location**: `backend/src/controllers/alertController.ts`

**Key Functions:**
- `createAlert(req, res)` - Creates alert record, emits socket event
- `getAlerts(req, res)` - Gets alerts with filtering
- `updateAlertStatus(req, res)` - Marks alert as resolved
- `deleteAlert(req, res)` - Deletes alert

**Alert Record:**
```json
{
  "alert_id": 500,
  "device_id": 1,
  "serial_number": "ABC123",
  "user_id": 24,
  "alert_type": "low_battery",
  "alert_description": "Battery level below 20%",
  "trigger_type": "automatic",
  "is_resolved": false,
  "timestamp": "2024-01-15T10:30:00Z",
  "created_at": "2024-01-15T10:30:00Z"
}
```

---

### activityController.ts
**Location**: `backend/src/controllers/activityController.ts`

**Key Functions:**
- `logActivity(req, res)` - Records activity event, emits socket event
- `getActivityHistory(req, res)` - Gets activity records

**Activity Log Record:**
```json
{
  "id": 300,
  "device_id": 1,
  "event_type": "sos_pressed",
  "payload": {
    "button_id": "SOS",
    "duration_ms": 500
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

### mainController.ts
**Location**: `backend/src/controllers/mainController.ts`

**Key Functions:**
- `getProfile(req, res)` - Returns current user profile with credentials logging
- `updateProfile(req, res)` - Updates user information
- `changePassword(req, res)` - Changes user password

**User Profile Response:**
```json
{
  "user_id": 24,
  "name": "John Doe",
  "blind_full_name": "Juan Dela Cruz",
  "blind_age": 45,
  "blind_phone_number": "+63912345678",
  "first_name": "John",
  "last_name": "Doe",
  "email": "test@gmail.com",
  "phone_number": "+63912345678",
  "impairment_level": "total",
  "device_id": 1,
  "is_verified": true,
  "avatar": "https://...",
  "relationship": "self",
  "created_at": "2024-01-01T00:00:00Z",
  "updated_at": "2024-01-15T10:30:00Z"
}
```

---

## Database Schema

### Core Tables

#### `user` Table
Primary user account table.

| Column | Type | Key | Description |
|--------|------|-----|-------------|
| user_id | INT | PRIMARY | Auto-increment user ID |
| name | VARCHAR(100) | | Full name |
| blind_full_name | VARCHAR(100) | | Original blind person's name |
| blind_age | INT | | Age of blind person |
| blind_phone_number | VARCHAR(20) | | Blind person's phone |
| first_name | VARCHAR(100) | | First name |
| last_name | VARCHAR(100) | | Last name |
| email | VARCHAR(100) | UNIQUE | Email address |
| phone_number | VARCHAR(20) | | Phone number |
| impairment_level | VARCHAR(50) | | Degree of visual impairment |
| device_id | INT | | Associated device |
| password | VARCHAR(255) | | Bcrypt hashed password |
| password_changed_at | DATETIME | | Last password change |
| is_verified | TINYINT(1) | | Email verification status |
| verification_code | VARCHAR(10) | | Email verification code |
| refresh_token | VARCHAR(255) | | JWT refresh token |
| reset_token | VARCHAR(255) | | Password reset token |
| reset_token_expires | DATETIME | | Token expiration |
| avatar | VARCHAR(255) | | Profile picture URL |
| relationship | VARCHAR(50) | | User relationship (self/caregiver) |
| terms_accepted_at | DATETIME | | When terms accepted |
| privacy_accepted_at | DATETIME | | When privacy accepted |
| created_at | TIMESTAMP | INDEX | Creation timestamp |
| updated_at | TIMESTAMP | | Last update timestamp |

#### `device` Table
IoT device registry.

| Column | Type | Key | Description |
|--------|------|-----|-------------|
| device_id | INT | PRIMARY | Auto-increment device ID |
| serial_number | VARCHAR(100) | UNIQUE | Unique device serial |
| is_active | BIT(1) | | Active/inactive status |
| created_at | TIMESTAMP | | Creation timestamp |
| updated_at | TIMESTAMP | | Last update timestamp |

#### `device_status` Table
Real-time device status (updated by sensor readings).

| Column | Type | Key | Description |
|--------|------|-----|-------------|
| device_id | INT | PRIMARY | Links to device table |
| obstacle_distance | FLOAT | | Distance to obstacle (cm) |
| obstacle_severity | VARCHAR(10) | | "low", "medium", "high" |
| gsm_connected | TINYINT(1) | | GSM/cellular connection status |
| gsm_signal_strength | INT | | Signal strength in dBm |
| button_action | VARCHAR(10) | | Last button pressed (SOS, etc) |
| vibration_pattern | INT | | Vibration pattern index |
| vibration_duration | INT | | Vibration duration (ms) |
| water_detected | TINYINT(1) | | Water detection status |
| water_sensor_value | INT | | Raw sensor reading |
| updated_at | TIMESTAMP | | Last update |

#### `location_log` Table
GPS location history.

| Column | Type | Key | Description |
|--------|------|-----|-------------|
| log_id | INT | PRIMARY | Auto-increment log ID |
| device_id | INT | INDEX | Links to device |
| serial_number | VARCHAR(100) | | Device serial number |
| latitude | FLOAT(10,6) | INDEX | GPS latitude |
| longitude | FLOAT(10,6) | | GPS longitude |
| altitude | FLOAT | | Height above sea level (m) |
| speed | FLOAT | | Movement speed (m/s) |
| heading | FLOAT | | Direction heading (degrees) |
| accuracy | FLOAT | | GPS accuracy (m) |
| signal_strength | INT | | GPS signal strength (dBm) |
| street_name | VARCHAR(255) | | Reverse geocoded street |
| barangay | VARCHAR(255) | | Barangay/district |
| city_name | VARCHAR(255) | | City/municipality |
| place_name | VARCHAR(255) | | Named location |
| context_tag | VARCHAR(255) | | Activity context (Walking, Idle, etc) |
| poi_name | VARCHAR(255) | | Nearest POI name |
| poi_type | VARCHAR(100) | | POI category (landmark, hospital, etc) |
| poi_distance_m | INT | | Distance to POI (meters) |
| poi_distance_km | FLOAT | | Distance to POI (kilometers) |
| poi_lat | FLOAT(10,6) | | POI latitude |
| poi_lon | FLOAT(10,6) | | POI longitude |
| timestamp | DATETIME | INDEX | GPS timestamp |
| created_at | TIMESTAMP | | Record creation time |

#### `battery_status` Table
Battery level history.

| Column | Type | Key | Description |
|--------|------|-----|-------------|
| battery_id | INT | PRIMARY | Auto-increment ID |
| device_id | INT | INDEX | Links to device |
| battery_level | DECIMAL(5,2) | | Percentage 0-100 |
| timestamp | DATETIME | INDEX | Reading timestamp |

#### `water_detector_status` Table
Water detection sensor readings.

| Column | Type | Key | Description |
|--------|------|-----|-------------|
| water_id | INT | PRIMARY | Auto-increment ID |
| device_id | INT | INDEX | Links to device |
| detected | TINYINT(1) | | Water detected flag |
| sensor_value | INT | | Raw analog value |
| sensitivity_level | INT | | Sensitivity threshold (default 500) |
| timestamp | DATETIME | INDEX | Reading timestamp |

#### `night_reflector_status` Table
Night reflector (LED) status.

| Column | Type | Key | Description |
|--------|------|-----|-------------|
| reflector_id | INT | PRIMARY | Auto-increment ID |
| device_id | INT | INDEX | Links to device |
| status | ENUM('on','off') | | Reflector state |
| timestamp | DATETIME | INDEX | Status change time |

#### `sensor_log` Table
Generic sensor data logging.

| Column | Type | Key | Description |
|--------|------|-----|-------------|
| sens_log_id | INT | PRIMARY | Auto-increment ID |
| device_id | INT | INDEX | Links to device |
| sensor_type | VARCHAR(50) | INDEX | Sensor name (temperature, humidity, etc) |
| sensor_value | DECIMAL(10,4) | | Reading value |
| timestamp | DATETIME | INDEX | Reading timestamp |

#### `alert` Table
User alerts and notifications.

| Column | Type | Key | Description |
|--------|------|-----|-------------|
| alert_id | INT | PRIMARY | Auto-increment ID |
| device_id | INT | INDEX | Links to device |
| user_id | INT | INDEX | Links to user |
| serial_number | VARCHAR(100) | | Device serial |
| alert_type | VARCHAR(50) | | Type (low_battery, water_detected, etc) |
| alert_description | TEXT | | Alert message |
| trigger_type | VARCHAR(50) | | "automatic" or "manual" |
| is_resolved | BIT(1) | | Resolution status |
| resolved_at | DATETIME | | When resolved |
| timestamp | DATETIME | INDEX | Alert timestamp |
| created_at | TIMESTAMP | | Record creation |

#### `activity_log` Table
Device event activity log.

| Column | Type | Key | Description |
|--------|------|-----|-------------|
| id | INT | PRIMARY | Auto-increment ID |
| device_id | INT | INDEX | Links to device |
| event_type | VARCHAR(64) | | Event name (sos_pressed, etc) |
| payload | JSON | | Event data (flexible structure) |
| timestamp | DATETIME | INDEX | Event timestamp |

#### `emergency_log` Table
Emergency events history.

| Column | Type | Key | Description |
|--------|------|-----|-------------|
| id | INT | PRIMARY | Auto-increment ID |
| device_id | INT | INDEX | Links to device |
| event_type | VARCHAR(64) | | Type of emergency |
| status | VARCHAR(64) | | Resolution status |
| triggered_by | VARCHAR(100) | | Who triggered it |
| timestamp | DATETIME | INDEX | Event timestamp |

#### `contact` Table
Emergency contacts.

| Column | Type | Key | Description |
|--------|------|-----|-------------|
| contact_id | INT | PRIMARY | Auto-increment ID |
| name | VARCHAR(100) | | Contact name |
| phone_number | VARCHAR(20) | UNIQUE | Contact phone |
| email | VARCHAR(100) | | Contact email |
| password | VARCHAR(255) | | Auth password |
| google_id | VARCHAR(128) | | Google OAuth ID |
| is_active | BIT(1) | | Active status |
| created_at | TIMESTAMP | | Creation time |

#### `user_contact` Table
Linking table between users and contacts.

| Column | Type | Key | Description |
|--------|------|-----|-------------|
| user_contact_id | INT | PRIMARY | Auto-increment ID |
| user_id | INT | INDEX | Links to user |
| contact_id | INT | INDEX | Links to contact |
| relationship | VARCHAR(50) | INDEX | Relationship (parent, sibling, etc) |
| created_at | TIMESTAMP | | Creation time |

---

## Real-Time Logic (Socket.io)

### Server Configuration
**File**: `backend/src/app.ts`

```typescript
const io = socketIO(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true
  }
});

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);
  
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
  });
});

app.set('io', io);
```

### Client Setup
**File**: `frontend/src/utils/SocketManager.ts`

```typescript
import io from 'socket.io-client';

const socket = io(process.env.REACT_APP_BACKEND_URL, {
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionAttempts: 5
});
```

### Real-Time Events

#### 1. Location Update Event
**Emitter**: `locationController.ts` line 404  
**Event Name**: `location_update`  
**Emission Trigger**: After successful location_log creation  

**Event Payload:**
```json
{
  "device_id": 1,
  "serial_number": "ABC123",
  "latitude": 10.3157,
  "longitude": 123.8854,
  "street_name": "Main Street",
  "city_name": "Manila",
  "place_name": "City Center",
  "context_tag": "Walking",
  "timestamp": "2024-01-15T10:30:00Z",
  "poi_name": "Plaza Mayor",
  "poi_type": "landmark",
  "poi_distance_km": 0.25,
  "poi_distance_m": 250,
  "poi_lat": 10.3160,
  "poi_lon": 123.8860
}
```

**Frontend Listener** (Dashboard):
```typescript
useEffect(() => {
  socket.on('location_update', (data) => {
    // Update map marker
    // Update location display
  });
}, []);
```

---

#### 2. Water Detection Event
**Emitter**: `waterController.ts` line 208  
**Event Name**: `water_detection`  
**Emission Trigger**: After water_detector_status creation when water_detected = true  

**Event Payload:**
```json
{
  "device_id": 1,
  "detected": true,
  "sensor_value": 750,
  "sensitivity_level": 500,
  "timestamp": "2024-01-15T10:30:00Z"
}
```

**Frontend Listener** (Dashboard/Alerts):
```typescript
useEffect(() => {
  socket.on('water_detection', (data) => {
    if (data.detected) {
      // Show water alert
      // Trigger notification
    }
  });
}, []);
```

---

#### 3. Emergency Alert Event
**Emitter**: `alertController.ts` line 57  
**Event Name**: `emergency_alert`  
**Emission Trigger**: After alert creation with critical alert type  

**Event Payload:**
```json
{
  "alert_id": 500,
  "device_id": 1,
  "user_id": 24,
  "alert_type": "sos_emergency",
  "alert_description": "SOS Button Pressed - Emergency Requested",
  "trigger_type": "manual",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

**Frontend Listener** (Dashboard/Alerts):
```typescript
useEffect(() => {
  socket.on('emergency_alert', (data) => {
    // Show critical alert modal
    // Notify emergency contacts
  });
}, []);
```

---

#### 4. Sensor Log Event
**Emitter**: `activityController.ts` line 90  
**Event Name**: `sensor_log`  
**Emission Trigger**: After activity_log creation  

**Event Payload:**
```json
{
  "id": 300,
  "device_id": 1,
  "event_type": "sos_pressed",
  "payload": {
    "button_id": "SOS",
    "duration_ms": 500
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

**Frontend Listener** (Activity Feed):
```typescript
useEffect(() => {
  socket.on('sensor_log', (data) => {
    // Add to activity feed
    // Update last activity timestamp
  });
}, []);
```

---

### Broadcasting Strategy

- **Global Broadcast**: `io.emit()` - Sends to all connected clients
- **Room-Based**: Can be enhanced with `io.to(device_id).emit()` for per-device updates
- **User-Specific**: Can be enhanced with `socket.join(user_id)` for user notifications

**Future Enhancement**:
```typescript
// In authMiddleware or connection handler
socket.join(`device_${device_id}`);
socket.join(`user_${user_id}`);

// Emit to specific device
io.to(`device_${device_id}`).emit('location_update', data);

// Emit to specific user
io.to(`user_${user_id}`).emit('alert', data);
```

---

## Technology Stack

### Frontend
- **Framework**: React 19.1.1
- **Language**: TypeScript 5.x
- **UI Library**: Material-UI (MUI) 7.3.4
- **Routing**: React Router 7.9.1
- **Real-Time**: Socket.io-client 4.8.1
- **HTTP Client**: Fetch API with JWT handling
- **State Management**: React Context API
- **Build Tool**: Vite (bundled with Create React App)

### Backend
- **Framework**: Express.js 4.17.1
- **Language**: TypeScript 5.x
- **Runtime**: Node.js
- **Real-Time**: Socket.io 4.8.1
- **Database**: MySQL 8.0 (via mysql2 driver 3.15.0)
- **Authentication**: JWT (jsonwebtoken 9.0.2)
- **Password Hashing**: Bcrypt 6.0.0
- **Caching**: Redis/Valkey 5.8.3
- **HTTP Logging**: Morgan 1.10.1
- **CORS**: Express CORS middleware
- **Environment**: dotenv configuration

### Deployment
- **Frontend**: Netlify (automatic builds from git)
- **Backend**: Render.com (Node.js runtime)
- **Database**: MySQL on render-managed PostgreSQL or external MySQL
- **Environment Variables**: Managed in respective deployment platforms

### Key Dependencies

**Backend package.json:**
```json
{
  "dependencies": {
    "express": "^4.17.1",
    "socket.io": "^4.8.1",
    "mysql2": "^3.15.0",
    "jsonwebtoken": "^9.0.2",
    "bcryptjs": "^2.4.3",
    "morgan": "^1.10.1",
    "cors": "^2.8.5",
    "dotenv": "^16.0.0",
    "redis": "^5.8.3",
    "axios": "^1.4.0"
  },
  "devDependencies": {
    "typescript": "^5.0.0",
    "@types/express": "^4.17.17",
    "@types/node": "^20.0.0"
  }
}
```

---

## Integration Summary

### ESP32 Integration Path

To integrate ESP32 device data:

1. **Connect to Backend**
   - Use HTTP client library (HTTPClient.h)
   - Send POST requests to: `https://gabay-backend.onrender.com/api/*`
   - Include Authorization header: `Bearer {access_token}`

2. **Send Location Data**
   - POST to `/api/location` with device_id, latitude, longitude
   - Include optional fields: altitude, speed, heading, accuracy, signal_strength
   - Frequency: Every 5-10 seconds or on significant movement

3. **Send Battery Status**
   - POST to `/api/battery` with device_id, battery_level percentage
   - Frequency: Every 30 seconds or on 5% change

4. **Send Water Detection**
   - POST to `/api/water` with device_id, detected flag, sensor_value
   - Frequency: On state change or every 10 seconds

5. **Send Sensor Data**
   - POST to `/api/sensor` with device_id, sensor_type, sensor_value
   - Supported types: temperature, humidity, pressure, etc.

6. **Log Activities**
   - POST to `/api/activity` with device_id, event_type, payload
   - Examples: sos_pressed, reflector_toggle, obstacle_detected

7. **Receive Real-Time Updates**
   - Connect to Socket.io: `https://gabay-backend.onrender.com`
   - Listen for: location_update, water_detection, emergency_alert, sensor_log
   - Use for dashboard refresh without polling

---

**Last Updated**: January 15, 2024  
**Database Version**: schema.sql  
**API Version**: v1
