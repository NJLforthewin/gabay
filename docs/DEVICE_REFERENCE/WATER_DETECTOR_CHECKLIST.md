# Water Detector - Real Device Integration Checklist

## Pre-Integration (Setup)

### Hardware
- [ ] Capacitive moisture sensor or water drop module acquired
- [ ] Arduino Uno/Mini available
- [ ] USB cable for Arduino programming
- [ ] GSM module (SIM800L or SIM900) ready
- [ ] Power supply (3.3V-5V) available
- [ ] Test water for sensor calibration

### Software
- [ ] Arduino IDE installed
- [ ] Backend code pulled (water detector files created)
- [ ] Database schema updated (water_detector_status table)
- [ ] Backend builds successfully (`npm run build`)

---

## Hardware Integration

### Sensor Wiring
- [ ] Water sensor VCC → Arduino 5V
- [ ] Water sensor GND → Arduino GND
- [ ] Water sensor AO (Analog Out) → Arduino A0
- [ ] All connections verified with multimeter (if available)

### Arduino Setup
- [ ] Board selected: Arduino Uno (or your board)
- [ ] Port selected correctly (COM3, COM4, etc.)
- [ ] Libraries installed:
  - [ ] SoftwareSerial (built-in)
  - [ ] SIM800L / GPRS library
  - [ ] TinyGPS++ (for future GPS enhancement)
  - [ ] ArduinoJson

### Sensor Calibration
- [ ] Sensor powered on for 1 minute (stabilization)
- [ ] Read dry value (no water): `DRY_VALUE = ____`
- [ ] Read wet value (with water): `WET_VALUE = ____`
- [ ] Calculate threshold: `THRESHOLD = (DRY_VALUE + WET_VALUE) / 2 = ____`
- [ ] Update Arduino code with values

---

## Arduino Code Implementation

### Code Structure
- [ ] Include required libraries (SoftwareSerial, ArduinoJson)
- [ ] Define GSM software serial (pins 7, 8 recommended)
- [ ] Define water sensor pin (A0 recommended)
- [ ] Define sensitivity threshold from calibration
- [ ] Define server IP and device_id

### Functions
- [ ] GSM connection test function implemented
- [ ] Water reading function implemented
- [ ] HTTP POST function implemented
- [ ] Detection logic implemented (threshold comparison)
- [ ] Main loop with 10-second send interval

### Testing in IDE
- [ ] Code compiles without errors
- [ ] Serial monitor selected (9600 baud)
- [ ] Uploaded to Arduino successfully
- [ ] Serial monitor shows "OK" responses
- [ ] GSM module responds to AT commands

---

## Backend Configuration

### Database
- [ ] MySQL running
- [ ] gabay_database (or your db) selected
- [ ] Schema updated:
  - [ ] `water_detector_status` table created
  - [ ] `device_status` updated with `water_detected`, `water_sensor_value` columns
- [ ] Verify tables:
  ```sql
  DESCRIBE water_detector_status;
  DESCRIBE device_status;
  ```

### Backend Start
- [ ] Node.js v18+ installed
- [ ] Backend dependencies: `npm install`
- [ ] Backend builds: `npm run build` (no errors)
- [ ] Backend starts: `npm run dev`
- [ ] Server listening on port 5000

### Verify Endpoints
- [ ] Health check: `curl http://localhost:5000/api/health`
- [ ] GET endpoint works: `curl http://localhost:5000/api/water` (expect 401 without token)
- [ ] POST endpoint works: `curl -X POST http://localhost:5000/api/water -H "Content-Type: application/json" -d '{"device_id":63,"detected":1,"sensor_value":850,"sensitivity_level":500}'`

---

## Network Configuration

### Local Network (First Test)
- [ ] Arduino and backend on same network
- [ ] Backend IP found: `ipconfig` (look for IPv4)
- [ ] Backend IP inserted in Arduino code: `const char* SERVER_IP = "192.168.X.X";`
- [ ] Firewall allows port 5000 (Windows Defender exception if needed)
- [ ] Ping test: `ping 192.168.X.X` from Arduino IDE serial monitor

### GSM Connection (Real Device)
- [ ] SIM card inserted in GSM module
- [ ] SIM card has active data plan
- [ ] Antenna connected to GSM module
- [ ] GSM module powered on
- [ ] GSM network registration verified:
  - Serial monitor shows `+CREG: 0,1` (registered)
  - Signal strength check: `AT+CSQ` shows good signal

---

## Real Device Testing

### First Test: Send Test Data
- [ ] Terminal 1: Start backend (`npm run dev`)
- [ ] Terminal 2: Monitor backend logs
- [ ] Terminal 3: Start Arduino
- [ ] Arduino serial monitor shows GSM "OK" responses
- [ ] Backend terminal shows incoming water detection POST
- [ ] Log shows: `💧 Water detection event for device 63`

### Verify Database Insertion
```bash
# Check if data arrived
mysql> SELECT * FROM water_detector_status WHERE device_id = 63 ORDER BY timestamp DESC LIMIT 5;
```
- [ ] Records showing in table
- [ ] Timestamps are recent
- [ ] Sensor values match what was sent

### Test Without Water (Normal State)
- [ ] Dry sensor (no water contact)
- [ ] Arduino reads value: should be 100-400
- [ ] Send: `detected=0`
- [ ] Database shows: `detected=0`

### Test With Water (Detection)
- [ ] Apply water to sensor
- [ ] Arduino reads value: should be 600-1000
- [ ] Send: `detected=1`
- [ ] Database shows: `detected=1`
- [ ] Alert created in `alert` table

### API Endpoint Testing
```bash
# Get latest status (need JWT token from login)
curl -H "Authorization: Bearer <token>" http://localhost:5000/api/water

# Get stats
curl -H "Authorization: Bearer <token>" http://localhost:5000/api/water/stats?days=1

# Get history
curl -H "Authorization: Bearer <token>" http://localhost:5000/api/water/history?limit=10
```
- [ ] All endpoints respond with data
- [ ] Data matches database records
- [ ] Timestamps are correct

---

## Dashboard Verification

### Frontend Connection
- [ ] Frontend running (`npm start` in frontend folder)
- [ ] Dashboard loads without errors
- [ ] Water detector card appears (if implemented)
- [ ] Shows latest water detection status
- [ ] Updates in real-time when new data arrives

### Real-Time Events (Socket.io)
- [ ] Browser console shows connection to Socket.io
- [ ] Arduino sends detection → browser receives `water_detection` event
- [ ] Water card updates immediately
- [ ] Alert notification appears if water detected

---

## Production Deployment

### Before Going Live
- [ ] All tests passed with actual hardware
- [ ] Data consistently being recorded
- [ ] No data loss over 1+ hour of operation
- [ ] Backend stable (no crashes)
- [ ] Alerts triggering correctly

### Production Server
- [ ] Backend deployed to production server
- [ ] Production IP/domain in Arduino code
- [ ] SSL/HTTPS configured (for production)
- [ ] Database backups enabled
- [ ] Monitoring configured (logs, errors)

### Live Testing
- [ ] Deploy Arduino to device
- [ ] Monitor for 24 hours
- [ ] Check database daily for new records
- [ ] Verify alerts reach users
- [ ] Monitor server resources

---

## Troubleshooting Checklist

### Arduino Shows Only "ERROR"
- [ ] Check SIM card is inserted correctly
- [ ] Verify power supply (should be 5V minimum for GSM)
- [ ] Check antenna connection on GSM module
- [ ] Try different SIM card
- [ ] Reset GSM module (power cycle)

### Server Unreachable from Arduino
- [ ] Verify backend is running: `npm run dev`
- [ ] Check firewall allows port 5000
- [ ] Verify server IP in Arduino code
- [ ] Ping server from PC on same network
- [ ] Check GSM has internet connectivity: `AT+CGATT?` should return 1

### Water Not Detected When Should Be
- [ ] Check sensor is properly connected (use multimeter)
- [ ] Recalibrate sensor (test dry and wet values)
- [ ] Lower the THRESHOLD value
- [ ] Check sensor leads aren't corroded
- [ ] Try different water (distilled vs tap)

### Data Not Appearing in Database
- [ ] Check database connection in backend
- [ ] Verify device_id exists: `SELECT * FROM device WHERE device_id = 63;`
- [ ] Check backend logs for errors
- [ ] Check if device_status table exists
- [ ] Review water_detector_status table schema

### Alerts Not Triggering
- [ ] Verify user_id matches device_id assignment
- [ ] Check alert table exists
- [ ] Verify water detection is actually happening (check database)
- [ ] Check no SQL errors in backend logs

---

## Performance Monitoring

### Daily Checks
- [ ] Check water_detector_status table row count
- [ ] Monitor database size growth
- [ ] Check backend CPU/memory usage
- [ ] Verify no error logs in backend

### Weekly Checks
- [ ] Review water detection statistics
- [ ] Check for any failed HTTP requests
- [ ] Verify alert system still functioning
- [ ] Test manual endpoint calls

### Monthly Checks
- [ ] Sensor accuracy test (calibrate again if needed)
- [ ] Database maintenance/optimization
- [ ] Review historical trends
- [ ] Update documentation with learnings

---

## Success Criteria

✅ **Implementation is SUCCESSFUL when:**

1. Arduino reads water sensor correctly
2. Arduino connects to backend via GSM
3. Backend receives POST requests consistently
4. Data stored in water_detector_status table
5. GET endpoints return correct data
6. Dashboard displays water status
7. Alerts triggered when water detected
8. System stable for 24+ hours
9. No data loss
10. Real-time events working (Socket.io)

---

## Support & Reference

- Arduino API: `docs/DEVICE_REFERENCE/WATER_DETECTOR_API_REFERENCE.md`
- Implementation Guide: `docs/DEVICE_REFERENCE/WATER_DETECTOR_IMPLEMENTATION.md`
- Backend Code: `src/controllers/waterController.ts`
- Database Schema: `db/schema.sql`

**Last Updated:** November 25, 2025
**Status:** ✅ Ready for Production Device Integration

