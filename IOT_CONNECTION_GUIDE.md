# IoT Device Connection Guide - Arduino + GSM to Dashboard

## Overview
Your smart cane (Arduino Uno/Mini + GSM module) → Backend Server → Dashboard Display

---

## Part 1: Understanding the Connection Flow

```
┌─────────────────────┐
│   Arduino Device    │
│  (Uno/Mini + GSM)   │
└──────────┬──────────┘
           │ GSM Data (via SIM card)
           │ Uses cellular network
           ▼
┌─────────────────────────────────────┐
│   Your Backend Server               │
│   (Express.js on port 5000)        │
│   - Receives HTTP POST requests    │
│   - Stores in MySQL database       │
└──────────┬──────────────────────────┘
           │ API Response
           │
           ▼
┌─────────────────────────────────────┐
│   Frontend Dashboard                │
│   - Displays real-time data        │
│   - Shows on maps/charts           │
│   - History tracking               │
└─────────────────────────────────────┘
```

---

## Part 2: Connection Method Decision

### Option A: REST API (Recommended for Simple Setup)
**Pros:**
- Simple HTTP POST requests
- No extra libraries needed
- Easy to debug
- Works with basic GSM module

**Cons:**
- Not real-time (slight delay)
- More data usage per request
- Connection overhead

**Best For:** Your scenario (Arduino + GSM module)

### Option B: WebSocket (Real-time)
**Pros:**
- Real-time bidirectional communication
- Lower bandwidth usage over time
- Persistent connection

**Cons:**
- More complex to implement on Arduino
- Requires advanced GSM library
- More power consumption

**Best For:** High-frequency data (every second)

### Option C: MQTT (Industrial IoT)
**Pros:**
- Lightweight protocol
- Best for battery-powered devices
- Publish/Subscribe model

**Cons:**
- Requires MQTT broker (extra service)
- More complex setup
- Overkill for your current needs

**Best For:** Large-scale IoT fleet

---

## Part 3: Recommended Setup - REST API Method

### Arduino Side Requirements

**Hardware:**
```
Arduino Uno or Mini
├── GSM Module (SIM800L or SIM900)
├── GPS Module (Neo-6M)
├── Accelerometer/Vibration Sensor
├── Battery (3.7V Li-Po or 4xAA)
└── SIM Card with data plan
```

**Libraries Needed:**
```cpp
// In Arduino IDE: Sketch > Include Library > Manage Libraries

1. SoftwareSerial          // Built-in (communicate with GSM)
2. SIM800L Library         // Search "SIM800L"
   OR
   GPRS Library            // Search "GPRS"
   
3. TinyGPS++               // For GPS parsing
4. ArduinoJson             // For JSON formatting (IMPORTANT!)
```

**Installation:**
```
Arduino IDE Menu:
Sketch → Include Library → Manage Libraries →
Search "SIM800L" → Install
Search "TinyGPS++" → Install
Search "ArduinoJson" → Install
```

### Backend Side (Your Server)

**Already Have:**
✅ `/api/location` - POST endpoint
✅ `/api/activity` - POST endpoint  
✅ `/api/battery-status` - POST endpoint (if exists)
✅ MySQL database with tables
✅ Authentication middleware

**What's Ready:**
```
http://your-server:5000/api/location
http://your-server:5000/api/activity
http://your-server:5000/api/dashboard/battery
```

---

## Part 4: Step-by-Step Connection Process

### Step 1: Set Up Arduino IDE
```
1. Download Arduino IDE from arduino.cc
2. Select Board: Tools > Board > Arduino Uno (or Mini)
3. Select Port: Tools > Port > COM3 (or your port)
4. Install GSM library: Sketch > Include Library > Manage Libraries
```

### Step 2: Configure GSM Connection
```cpp
// Arduino Code - Basic Setup
#include <SoftwareSerial.h>
#include <SIM800L.h>

// Create software serial for GSM (RX, TX pins)
SoftwareSerial gsmSerial(7, 8);  // RX on pin 7, TX on pin 8

void setup() {
  Serial.begin(9600);        // Monitor output
  gsmSerial.begin(9600);     // GSM module
  
  delay(3000);  // Wait for GSM to initialize
  
  // Power on GSM module
  sendCommand("AT", 1000);              // Test connection
  sendCommand("AT+CMGF=1", 1000);       // Set text mode
  sendCommand("AT+CNMI=2,1", 1000);     // SMS notification
  sendCommand("AT+CPIN?", 1000);        // Check SIM card
  sendCommand("AT+CREG?", 1000);        // Check network
  sendCommand("AT+CGATT=1", 1000);      // Attach to GPRS
}

void loop() {
  // Connection test will happen here
}

void sendCommand(String cmd, long timeout) {
  gsmSerial.println(cmd);
  long start = millis();
  while ((millis() - start) < timeout) {
    if (gsmSerial.available()) {
      Serial.println(gsmSerial.readStringUntil('\n'));
    }
  }
}
```

### Step 3: Test GSM Connection
```
Upload to Arduino → Open Serial Monitor → Look for:

Expected Output:
OK
OK
OK
+CPIN: READY
+CREG: 0,1    (Registered on network)
+CGATT: 1     (GPRS attached)

If you see OK responses → GSM is working!
If you see ERROR → Check:
  - SIM card inserted
  - Antenna connected
  - Correct RX/TX pins
  - Baud rate 9600
```

### Step 4: Configure Your Backend Server IP

**Find Your Server IP:**
```
Windows: ipconfig (look for IPv4 Address)
Linux: ifconfig
Mac: ifconfig

Example: 192.168.x.x or your public IP
```

**Update Arduino Code:**
```cpp
const char* SERVER_IP = "192.168.1.100";  // Your server IP
const int SERVER_PORT = 5000;              // Backend port
const char* DEVICE_ID = "63";              // Your device_id from database
```

### Step 5: Set Up HTTP POST Connection

```cpp
#include <ArduinoJson.h>

void sendDataToServer() {
  // Create JSON payload
  StaticJsonDocument<200> doc;
  doc["device_id"] = 63;
  doc["latitude"] = 14.5995;
  doc["longitude"] = 120.9842;
  doc["battery_level"] = 85;
  doc["timestamp"] = "2025-11-20T10:30:00Z";
  
  // Serialize to string
  String payload;
  serializeJson(doc, payload);
  
  // Send via GSM
  String httpRequest = "POST /api/location HTTP/1.1\r\n";
  httpRequest += "Host: 192.168.1.100:5000\r\n";
  httpRequest += "Content-Type: application/json\r\n";
  httpRequest += "Content-Length: " + String(payload.length()) + "\r\n";
  httpRequest += "Connection: close\r\n\r\n";
  httpRequest += payload;
  
  gsmSerial.print(httpRequest);
  
  // Wait for response
  delay(2000);
  while (gsmSerial.available()) {
    Serial.println(gsmSerial.readStringUntil('\n'));
  }
}
```

---

## Part 5: Connection Verification Checklist

### On Arduino:
- [ ] GSM module powered on
- [ ] SIM card inserted and has data plan
- [ ] GPS module connected (if using GPS)
- [ ] Serial output shows "OK" responses
- [ ] Connected to network (CREG shows 0,1)
- [ ] GPRS attached (CGATT shows 1)

### On Backend:
- [ ] Server running: `npm run dev`
- [ ] Port 5000 accessible
- [ ] `/api/location` endpoint working
- [ ] Database tables created
- [ ] User account exists with device_id assigned

### Network:
- [ ] Arduino can reach server IP (ping test)
- [ ] Firewall allows port 5000
- [ ] GSM network has data connectivity

### Testing:
- [ ] Send test data via curl first:
  ```bash
  curl -X POST http://localhost:5000/api/location \
    -H "Content-Type: application/json" \
    -d '{"device_id":63,"latitude":14.5995,"longitude":120.9842,"battery_level":85}'
  ```
- [ ] Check database for new records
- [ ] Check dashboard to see data display

---

## Part 6: Troubleshooting Connection Issues

| Problem | Cause | Solution |
|---------|-------|----------|
| GSM says "ERROR" | SIM not inserted or dead | Check SIM card, try different card |
| Can't connect to network | No signal or network locked | Move to better location, unlock SIM |
| Server unreachable | Wrong IP address | Verify IP with `ipconfig` |
| Connection timeout | Firewall blocking | Allow port 5000 in firewall |
| Data not arriving | Wrong device_id | Verify device_id in database |
| Battery drains fast | Sending too frequently | Increase interval to 30-60 seconds |

---

## Part 7: Third-Party Services (Optional)

### Do You Need Them?
**No** - Your current backend can handle everything

### But If You Want Extra Features:

| Service | Purpose | Cost | Need? |
|---------|---------|------|-------|
| **Arduino Cloud** | Hosting Arduino data | Free tier available | No |
| **ThingSpeak** | IoT data visualization | Free tier | No |
| **Blynk** | Mobile app control | Free tier | No |
| **AWS IoT Core** | Enterprise grade | Expensive | No |

**Recommendation:** Use your own backend (you already built it!)

---

## Part 8: Dependencies Summary

### Arduino Libraries (Install via IDE):
```
1. SIM800L or GPRS library
2. TinyGPS++ (if using GPS)
3. ArduinoJson (JSON formatting)
4. SoftwareSerial (built-in)
```

### Backend (Already Have):
```
✅ Express.js
✅ MySQL
✅ Socket.io (optional for real-time)
✅ Authentication middleware
```

### Frontend (Already Have):
```
✅ React components
✅ Map display
✅ Real-time updates via Socket.io
```

---

## Part 9: Connection Summary Diagram

```
Arduino Code Flow:
┌─────────────────────────────┐
│ 1. Initialize GSM via Serial│
└────────────┬────────────────┘
             │
             ▼
┌─────────────────────────────┐
│ 2. Send AT Commands         │
│    (Power on, Check SIM)    │
└────────────┬────────────────┘
             │
             ▼
┌─────────────────────────────┐
│ 3. Connect to Network       │
│    (Register, GPRS Attach)  │
└────────────┬────────────────┘
             │
             ▼
┌─────────────────────────────┐
│ 4. Create JSON Data         │
│    (ArduinoJson library)    │
└────────────┬────────────────┘
             │
             ▼
┌─────────────────────────────┐
│ 5. Send HTTP POST           │
│    To: /api/location        │
└────────────┬────────────────┘
             │
             ▼
┌─────────────────────────────┐
│ 6. Backend Receives & Stores│
│    In: database tables      │
└────────────┬────────────────┘
             │
             ▼
┌─────────────────────────────┐
│ 7. Frontend Displays        │
│    On: Dashboard            │
└─────────────────────────────┘
```

---

## Next Steps

**When You Have Arduino Ready:**

1. Upload basic GSM test code
2. Verify "OK" responses in Serial Monitor
3. Test network connection
4. Send first test data to backend
5. Verify in database
6. Check dashboard display

**Questions to Ask Hardware Team:**
- [ ] Which GSM module exactly? (SIM800L, SIM900, etc.)
- [ ] Which GPS module? (Neo-6M?)
- [ ] What data interval? (30 sec, 1 min, 5 min?)
- [ ] Power source? (Battery capacity?)
- [ ] Sensors included? (Accelerometer, vibration?)

---

## No Third-Party Service Needed!

Your backend is ready to receive data. You just need:
1. ✅ Arduino code to send data
2. ✅ GSM connection working
3. ✅ Correct endpoint URLs
4. ✅ Correct device_id and format

That's it! Everything else is already built.
