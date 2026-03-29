"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDeviceConnectivity = exports.getUserActivityLog = exports.getUserActivitySummary = exports.getObstacleStatus = exports.getWaterDetectorStatus = exports.getActivitySummary = exports.getReflectorStatus = exports.getRecentAlerts = exports.getBatteryLevels = exports.getDashboardData = exports.getDeviceInfo = exports.getLocationData = exports.getActivityLog = exports.getNightReflectorStatus = exports.getEmergencyStatus = exports.getDashboardDeviceBySerial = exports.getSensorLog = exports.getDeviceStatus = exports.getAllDevices = void 0;
const db_1 = require("../utils/db");
// Return all devices for dashboard
const getAllDevices = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const [result] = yield (0, db_1.query)('SELECT * FROM device');
        res.json(result);
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.getAllDevices = getAllDevices;
// Fetch real-time device status from device_status table
const getDeviceStatus = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    let deviceId = req.params.id;
    // If no deviceId param, use authenticated user's device
    if (!deviceId && ((_a = req.user) === null || _a === void 0 ? void 0 : _a.userId)) {
        // Query user's device_id
        const [userRows] = yield (0, db_1.query)('SELECT device_id FROM "user" WHERE user_id = $1', [req.user.userId]);
        const userRowArr = userRows;
        if (userRowArr.length > 0 && userRowArr[0].device_id) {
            deviceId = userRowArr[0].device_id;
        }
    }
    if (!deviceId) {
        return res.status(400).json({ success: false, message: 'No device ID found for user.' });
    }
    try {
        const [rows] = yield (0, db_1.query)(`SELECT * FROM device_status WHERE device_id = $1`, [deviceId]);
        if (Array.isArray(rows) && rows.length > 0) {
            res.status(200).json({ success: true, data: rows[0] });
        }
        else {
            res.status(404).json({ success: false, message: 'No status found for device.' });
        }
    }
    catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch device status', error: error instanceof Error ? error.message : error });
    }
});
exports.getDeviceStatus = getDeviceStatus;
// Fetch recent sensor events from activity_log for dashboard sensor card
const getSensorLog = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _b;
    try {
        // Get current user's device_id
        const userId = (_b = req.user) === null || _b === void 0 ? void 0 : _b.userId;
        if (!userId) {
            return res.status(200).json({ success: true, data: [] });
        }
        const [userRows] = yield (0, db_1.query)('SELECT device_id FROM "user" WHERE user_id = $1', [userId]);
        const userRowArr = userRows;
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(200).json({ success: true, data: [] });
        }
        const deviceId = userRowArr[0].device_id;
        // Fetch the latest 50 sensor events from sensor_log table
        const [rows] = yield (0, db_1.query)(`
            SELECT sl.sens_log_id as id, sl.device_id, d.serial_number, sl.sensor_type as event_type, sl.sensor_value as payload, sl.timestamp
            FROM sensor_log sl
            JOIN device d ON sl.device_id = d.device_id
            WHERE sl.device_id = $1 
            ORDER BY sl.timestamp DESC
            LIMIT 50
        `, [deviceId]);
        // Format response - parse payload and flatten the fields
        const data = rows.map((row) => {
            let payload = {};
            try {
                payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : (row.payload || {});
            }
            catch (e) {
                console.error('[getSensorLog] Failed to parse payload:', row.payload, e);
                payload = {};
            }
            // Debug log for obstacle events to verify distance is being extracted
            if (row.event_type === 'obstacle') {
                console.log('[getSensorLog] Obstacle event - raw payload:', row.payload, 'parsed:', payload, 'distance:', payload === null || payload === void 0 ? void 0 : payload.distance);
            }
            return {
                id: row.id,
                device_id: row.device_id,
                serial_number: row.serial_number,
                event_type: row.event_type,
                payload: payload,
                timestamp: row.timestamp,
                // Flatten payload fields for easier access in frontend
                distance: payload === null || payload === void 0 ? void 0 : payload.distance,
                direction: payload === null || payload === void 0 ? void 0 : payload.direction,
                severity: payload === null || payload === void 0 ? void 0 : payload.severity,
                button: payload === null || payload === void 0 ? void 0 : payload.button,
                action: payload === null || payload === void 0 ? void 0 : payload.action,
                pattern: payload === null || payload === void 0 ? void 0 : payload.pattern,
                duration_ms: payload === null || payload === void 0 ? void 0 : payload.duration_ms,
                duration: payload === null || payload === void 0 ? void 0 : payload.duration,
                signal_strength: payload === null || payload === void 0 ? void 0 : payload.signal_strength,
                connected: payload === null || payload === void 0 ? void 0 : payload.connected,
                detected: payload === null || payload === void 0 ? void 0 : payload.detected,
                step_count: payload === null || payload === void 0 ? void 0 : payload.step_count,
            };
        });
        res.status(200).json({ success: true, data });
    }
    catch (error) {
        res.status(200).json({ success: true, data: [] });
    }
});
exports.getSensorLog = getSensorLog;
// Get dashboard device info by serial number
const getDashboardDeviceBySerial = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const serialNumber = req.params.serial_number;
    try {
        const [deviceRows] = yield (0, db_1.query)(`SELECT * FROM device WHERE serial_number = $1 LIMIT 1`, [serialNumber]);
        const device = deviceRows[0];
        if (!device) {
            return res.status(404).json({ error: 'Device not found in device table' });
        }
        const [locationRows] = yield (0, db_1.query)(`SELECT * FROM location_log WHERE device_id = $1 ORDER BY timestamp DESC LIMIT 1`, [device.device_id]);
        const location = locationRows[0];
        res.status(200).json(Object.assign(Object.assign({}, device), location));
    }
    catch (error) {
        console.error('[Dashboard Device Serial Error]', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});
exports.getDashboardDeviceBySerial = getDashboardDeviceBySerial;
const getEmergencyStatus = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _c;
    try {
        const userId = (_c = req.user) === null || _c === void 0 ? void 0 : _c.userId;
        if (!userId) {
            return res.status(200).json({
                success: true,
                status: 'safe',
                message: 'No user',
                timestamp: null
            });
        }
        // Get user's device_id
        const [userRows] = yield (0, db_1.query)('SELECT device_id FROM "user" WHERE user_id = $1', [userId]);
        const userRowArr = userRows;
        const deviceId = userRowArr.length > 0 ? userRowArr[0].device_id : 118;
        if (!deviceId) {
            return res.status(200).json({
                success: true,
                status: 'safe',
                message: 'No device assigned',
                timestamp: null
            });
        }
        // Get latest panic_button or emergency event from activity_log
        const [rows] = yield (0, db_1.query)(`
            SELECT 
                event_type,
                payload,
                timestamp,
                EXTRACT(EPOCH FROM (NOW() - timestamp))/60 as minutes_ago
            FROM activity_log
            WHERE device_id = $1 AND event_type IN ('panic_button', 'emergency')
            ORDER BY timestamp DESC
            LIMIT 1
        `, [deviceId]);
        const rowArr = rows;
        if (rowArr.length === 0) {
            return res.status(200).json({
                success: true,
                status: 'safe',
                message: 'No emergency events',
                timestamp: null
            });
        }
        const event = rowArr[0];
        let payload = null;
        // Parse payload if it's a JSON string
        if (event.payload) {
            try {
                payload = typeof event.payload === 'string' ? JSON.parse(event.payload) : event.payload;
            }
            catch (e) {
                console.error('[Emergency Payload Parse Error]', e);
                payload = null;
            }
        }
        res.status(200).json({
            success: true,
            status: 'emergency',
            event_type: event.event_type,
            message: 'Panic button activated',
            timestamp: event.timestamp,
            minutes_ago: event.minutes_ago,
            payload: payload,
            location: (payload === null || payload === void 0 ? void 0 : payload.latitude) && (payload === null || payload === void 0 ? void 0 : payload.longitude) ?
                `https://maps.google.com/?q=${payload.latitude},${payload.longitude}`
                : null
        });
    }
    catch (error) {
        console.error('[getEmergencyStatus Error]', error);
        res.status(200).json({
            success: true,
            status: 'safe',
            message: 'Error fetching emergency status',
            timestamp: null
        });
    }
});
exports.getEmergencyStatus = getEmergencyStatus;
const getNightReflectorStatus = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _d;
    try {
        // Get current user's device_id
        const userId = (_d = req.user) === null || _d === void 0 ? void 0 : _d.userId;
        if (!userId) {
            return res.status(200).json({ success: true, data: [] });
        }
        const [userRows] = yield (0, db_1.query)('SELECT device_id FROM "user" WHERE user_id = $1', [userId]);
        const userRowArr = userRows;
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(200).json({ success: true, data: [] });
        }
        const deviceId = userRowArr[0].device_id;
        // Get ONLY the latest night reflector event from night_reflector_status table
        // This table stores ONLY night reflector events (dark_detected or light_detected)
        const [rows] = yield (0, db_1.query)(`
            SELECT 
                device_id, 
                status,
                payload,
                timestamp AS detected_at
            FROM night_reflector_status
            WHERE device_id = $1
            ORDER BY timestamp DESC
            LIMIT 1
        `, [deviceId]);
        // Map the status to display format with payload data
        // Status enum in DB is 'on'/'off' (lowercase)
        const mappedRows = rows.map(row => {
            var _a;
            let payload = {};
            try {
                if (row.payload) {
                    payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload;
                }
            }
            catch (e) {
                console.error('[getNightReflectorStatus] Payload parse error:', e);
            }
            return {
                device_id: row.device_id,
                event_type: ((_a = row.status) === null || _a === void 0 ? void 0 : _a.toLowerCase()) === 'on' ? 'dark_detected' : 'light_detected',
                status: row.status,
                detected_at: row.detected_at,
                payload: payload,
                ldr_value: payload === null || payload === void 0 ? void 0 : payload.ldr_value,
                led_status: payload === null || payload === void 0 ? void 0 : payload.led_status,
                brightness_level: payload === null || payload === void 0 ? void 0 : payload.brightness_level,
                device_timestamp: payload === null || payload === void 0 ? void 0 : payload.timestamp // Prefer device timestamp if available
            };
        });
        res.status(200).json({ success: true, data: mappedRows });
    }
    catch (error) {
        res.status(200).json({ success: true, data: [] });
    }
});
exports.getNightReflectorStatus = getNightReflectorStatus;
const getActivityLog = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _e;
    try {
        // Get current user's device_id
        const userId = (_e = req.user) === null || _e === void 0 ? void 0 : _e.userId;
        if (!userId) {
            return res.status(200).json({ success: true, data: [] });
        }
        const [userRows] = yield (0, db_1.query)('SELECT device_id FROM "user" WHERE user_id = $1', [userId]);
        const userRowArr = userRows;
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(200).json({ success: true, data: [] });
        }
        const deviceId = userRowArr[0].device_id;
        // Get latest activity logs (not just the most recent one) for THIS user's device
        // Returns user movement activities (walking, idle, running, error)
        const [rows] = yield (0, db_1.query)(`
            SELECT al.id, al.device_id, al.event_type AS activity_type, al.payload, al.timestamp,
                   d.serial_number
            FROM activity_log al
            JOIN device d ON al.device_id = d.device_id
            WHERE al.device_id = $1
            ORDER BY al.timestamp DESC
            LIMIT 50
        `, [deviceId]);
        res.status(200).json({ success: true, data: rows || [] });
    }
    catch (error) {
        console.error('[getActivityLog Error]', error);
        res.status(200).json({ success: true, data: [] });
    }
});
exports.getActivityLog = getActivityLog;
const getLocationData = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _f, _g;
    try {
        // Get current user's device_id
        const userId = (_f = req.user) === null || _f === void 0 ? void 0 : _f.userId;
        const startTime = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.log(`${startTime} [INFO]: 📍 [server]: Location data request received`);
        if (!userId) {
            console.log(`${startTime} [WARN]: ⚠️ [server]: Request missing authentication`);
            return res.status(200).json({ success: true, data: [] });
        }
        const [userRows] = yield (0, db_1.query)('SELECT device_id FROM "user" WHERE user_id = $1', [userId]);
        let deviceId = userRows && Array.isArray(userRows) && userRows.length > 0 ? (_g = userRows[0]) === null || _g === void 0 ? void 0 : _g.device_id : null;
        // If user doesn't have a device_id assigned, try to get the first/most recent device's location
        if (!deviceId) {
            const fallbackTime = new Date().toLocaleString('en-US', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
            console.log(`${fallbackTime} [WARN]: ⚠️ [server]: Device not configured - returning empty data`);
            deviceId = 118; // Fallback to device 118 for testing
        }
        // Get latest location for this device
        const [rows] = yield (0, db_1.query)(`
            SELECT l.device_id, d.serial_number, l.latitude, l.longitude, l.timestamp,
                   l.street_name, l.city_name, l.place_name, l.context_tag,
                   l.poi_name, l.poi_type, l.poi_distance_km, l.poi_distance_m
            FROM location_log l
            JOIN device d ON l.device_id = d.device_id
            WHERE l.device_id = $1
            ORDER BY l.timestamp DESC
            LIMIT 1
        `, [deviceId]);
        if (!rows || rows.length === 0) {
            const noDataTime = new Date().toLocaleString('en-US', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
            console.log(`${noDataTime} [WARN]: ⚠️ [server]: No location data available`);
            return res.status(200).json({ success: true, data: [] });
        }
        const mappedRows = rows.map((row) => {
            var _a, _b, _c, _d, _e, _f, _g, _h;
            return (Object.assign(Object.assign({}, row), { street_name: (_a = row.street_name) !== null && _a !== void 0 ? _a : null, city_name: (_b = row.city_name) !== null && _b !== void 0 ? _b : null, place_name: (_c = row.place_name) !== null && _c !== void 0 ? _c : null, context_tag: (_d = row.context_tag) !== null && _d !== void 0 ? _d : null, poi_name: (_e = row.poi_name) !== null && _e !== void 0 ? _e : null, poi_type: (_f = row.poi_type) !== null && _f !== void 0 ? _f : null, poi_distance_km: (_g = row.poi_distance_km) !== null && _g !== void 0 ? _g : null, poi_distance_m: (_h = row.poi_distance_m) !== null && _h !== void 0 ? _h : null }));
        });
        const successTime = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.log(`${successTime} [INFO]: ✓ [server]: Location data retrieved successfully`);
        res.status(200).json({ success: true, data: mappedRows });
    }
    catch (error) {
        const errorTime = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.error(`${errorTime} [ERROR]: ❌ [server]: Location data retrieval failed`);
        res.status(200).json({ success: true, data: [] });
    }
});
exports.getLocationData = getLocationData;
// Device Info Modal endpoint
const getDeviceInfo = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _h, _j, _k, _l, _m, _o, _p, _q;
    const deviceId = req.params.id;
    try {
        // Get device basic info
        const [deviceRows] = yield (0, db_1.query)(`SELECT d.device_id, d.serial_number FROM device d WHERE d.device_id = $1 LIMIT 1`, [deviceId]);
        const deviceResult = deviceRows;
        if (!deviceResult || deviceResult.length === 0) {
            return res.status(404).json({ error: 'Device not found' });
        }
        const device = deviceResult[0];
        // Get device status
        const [statusRows] = yield (0, db_1.query)(`SELECT * FROM device_status WHERE device_id = $1 LIMIT 1`, [deviceId]);
        const status = statusRows[0] || {};
        // Get latest location
        const [locationRows] = yield (0, db_1.query)(`SELECT latitude, longitude, altitude, speed, heading, accuracy, signal_strength, 
                    street_name, place_name, context_tag, city_name, timestamp,
                    poi_name, poi_type, poi_distance_km, poi_distance_m
             FROM location_log WHERE device_id = $1 ORDER BY timestamp DESC LIMIT 1`, [deviceId]);
        let location = locationRows[0] || {};
        // If poi_name is missing, fetch it on-demand using findNearestPOI
        if (!location.poi_name && location.latitude && location.longitude) {
            try {
                const { findNearestPOI } = require('../utils/reverseGeocode');
                const poiData = yield findNearestPOI(location.latitude, location.longitude, 2000);
                if (poiData) {
                    location.poi_name = poiData.poi_name;
                    location.poi_type = poiData.poi_type;
                    location.poi_distance_km = poiData.poi_distance_km;
                    location.poi_distance_m = poiData.poi_distance_m;
                }
                else {
                    // Try with larger radius
                    const poiDataLarge = yield findNearestPOI(location.latitude, location.longitude, 20000);
                    if (poiDataLarge) {
                        location.poi_name = poiDataLarge.poi_name;
                        location.poi_type = poiDataLarge.poi_type;
                        location.poi_distance_km = poiDataLarge.poi_distance_km;
                        location.poi_distance_m = poiDataLarge.poi_distance_m;
                    }
                }
            }
            catch (poiErr) {
                console.warn('[Device Info] Failed to fetch POI on-demand:', poiErr);
            }
        }
        res.status(200).json(Object.assign(Object.assign(Object.assign(Object.assign({}, device), status), location), { street_name: (_h = location.street_name) !== null && _h !== void 0 ? _h : null, place_name: (_j = location.place_name) !== null && _j !== void 0 ? _j : null, context_tag: (_k = location.context_tag) !== null && _k !== void 0 ? _k : null, city_name: (_l = location.city_name) !== null && _l !== void 0 ? _l : null, poi_name: (_m = location.poi_name) !== null && _m !== void 0 ? _m : null, poi_type: (_o = location.poi_type) !== null && _o !== void 0 ? _o : null, poi_distance_km: (_p = location.poi_distance_km) !== null && _p !== void 0 ? _p : null, poi_distance_m: (_q = location.poi_distance_m) !== null && _q !== void 0 ? _q : null }));
    }
    catch (error) {
        console.error('[Device Info Error]', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});
exports.getDeviceInfo = getDeviceInfo;
const getDashboardData = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _r;
    try {
        // Get current user info and their assigned device's serial_number
        let user = null;
        let deviceId = null;
        if ((_r = req.user) === null || _r === void 0 ? void 0 : _r.userId) {
            // Get user row
            const [userRows] = yield (0, db_1.query)('SELECT * FROM "user" WHERE user_id = $1', [req.user.userId]);
            const userRowArr = userRows;
            if (userRowArr.length > 0) {
                user = Object.assign({}, userRowArr[0]);
                deviceId = user.device_id;
                // Get device serial_number if user has device_id
                if (user.device_id) {
                    const [deviceRows] = yield (0, db_1.query)('SELECT serial_number FROM device WHERE device_id = $1', [user.device_id]);
                    const deviceRowArr = deviceRows;
                    if (deviceRowArr.length > 0) {
                        user.serial_number = deviceRowArr[0].serial_number;
                    }
                    else {
                        user.serial_number = null;
                    }
                    // Determine online status based on ACTUAL data received from device in last 30 seconds
                    // Check GPS location data from location_log table
                    const [gpsRows] = yield (0, db_1.query)(`SELECT MAX(timestamp) as last_timestamp FROM location_log WHERE device_id = $1 AND timestamp > (NOW() - INTERVAL '30 seconds')`, [user.device_id]);
                    const gpsRowArr = gpsRows;
                    const hasRecentGPS = gpsRowArr.length > 0 && gpsRowArr[0].last_timestamp !== null;
                    // Check sensor log data (obstacles, buttons, water detection, etc.)
                    const [sensorRows] = yield (0, db_1.query)(`SELECT MAX(timestamp) as last_timestamp FROM sensor_log WHERE device_id = $1 AND timestamp > (NOW() - INTERVAL '30 seconds')`, [user.device_id]);
                    const sensorRowArr = sensorRows;
                    const hasRecentSensor = sensorRowArr.length > 0 && sensorRowArr[0].last_timestamp !== null;
                    // Device is online if it has sent GPS OR sensor data in last 30 seconds
                    const isOnline = hasRecentGPS || hasRecentSensor;
                    user.device_active = isOnline ? 1 : 0;
                    // Get the most recent timestamp from either GPS or sensor data
                    const gpsTimestamp = gpsRowArr.length > 0 ? gpsRowArr[0].last_timestamp : null;
                    const sensorTimestamp = sensorRowArr.length > 0 ? sensorRowArr[0].last_timestamp : null;
                    const lastTimestamp = [gpsTimestamp, sensorTimestamp].filter(t => t).sort().pop();
                    user.last_heartbeat = lastTimestamp || null;
                    console.log(`[Dashboard] Device ${user.device_id}: GPS=${hasRecentGPS}, Sensor=${hasRecentSensor}, Online=${isOnline}`);
                }
                else {
                    user.serial_number = null;
                }
            }
        }
        // Get basic dashboard data from device_status table instead of non-existent view
        let dashboardData = [];
        if (deviceId) {
            const [statusRows] = yield (0, db_1.query)('SELECT * FROM device_status WHERE device_id = $1 LIMIT 1', [deviceId]);
            dashboardData = Array.isArray(statusRows) ? statusRows : [];
        }
        res.status(200).json({
            user,
            data: dashboardData
        });
    }
    catch (error) {
        console.error('[Dashboard SQL Error]', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});
exports.getDashboardData = getDashboardData;
const getBatteryLevels = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _s;
    try {
        // Get current user's device_id
        const userId = (_s = req.user) === null || _s === void 0 ? void 0 : _s.userId;
        if (!userId) {
            return res.status(200).json({ success: true, data: [] });
        }
        const [userRows] = yield (0, db_1.query)('SELECT device_id FROM "user" WHERE user_id = $1', [userId]);
        const userRowArr = userRows;
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(200).json({ success: true, data: [] });
        }
        const deviceId = userRowArr[0].device_id;
        // Get latest battery status WITH voltage
        const [rows] = yield (0, db_1.query)(`
      SELECT b.device_id, d.serial_number, b.battery_level, b.voltage, b.timestamp
      FROM battery_status b
      JOIN device d ON b.device_id = d.device_id
      WHERE b.device_id = $1
      ORDER BY b.timestamp DESC, b.battery_id DESC
      LIMIT 1
    `, [deviceId]);
        // Get device last online time (from activity_log or location_log)
        const [lastOnlineRows] = yield (0, db_1.query)(`
      SELECT MAX(timestamp) as last_online 
      FROM activity_log 
      WHERE device_id = $1
      UNION
      SELECT MAX(timestamp) as last_online 
      FROM location_log 
      WHERE device_id = $2
      ORDER BY last_online DESC
      LIMIT 1
    `, [deviceId, deviceId]);
        const lastOnlineArr = lastOnlineRows;
        const lastOnline = lastOnlineArr.length > 0 ? lastOnlineArr[0].last_online : null;
        const mappedRows = rows.map((row) => {
            var _a, _b, _c;
            return (Object.assign(Object.assign({}, row), { battery_level: (_a = row.battery_level) !== null && _a !== void 0 ? _a : null, voltage: (_b = row.voltage) !== null && _b !== void 0 ? _b : null, timestamp: (_c = row.timestamp) !== null && _c !== void 0 ? _c : null, last_online: lastOnline }));
        });
        res.status(200).json({ success: true, data: mappedRows });
    }
    catch (error) {
        res.status(200).json({ success: true, data: [] });
    }
});
exports.getBatteryLevels = getBatteryLevels;
const getRecentAlerts = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    res.status(200).json([]); // TODO: Implement real alert aggregation
});
exports.getRecentAlerts = getRecentAlerts;
const getReflectorStatus = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    res.status(200).json([]); // TODO: Implement real reflector status aggregation
});
exports.getReflectorStatus = getReflectorStatus;
/**
 * Enhanced activity summary for USER ACTIVITIES ONLY
 * Shows latest user activities: walking, idle, running, etc
 * EXCLUDES sensor events (obstacles, vibrations, button presses, GSM status, water detection)
 * Those sensor events belong in the Sensor Logs component
 * Also calculates total distance traveled from GPS coordinates
 */
const getActivitySummary = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _t;
    try {
        const userId = (_t = req.user) === null || _t === void 0 ? void 0 : _t.userId;
        if (!userId) {
            return res.status(200).json({
                success: true,
                data: [],
                summary: { totalDistance: 0, recentActivities: [] }
            });
        }
        const result = yield (0, db_1.query)('SELECT device_id FROM "user" WHERE user_id = $1', [userId]);
        const userRowsArray = Array.isArray(result) ? result[0] : [];
        const userRowArr = Array.isArray(userRowsArray) ? userRowsArray : [];
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(200).json({
                success: true,
                data: [],
                summary: { totalDistance: 0, recentActivities: [] }
            });
        }
        const deviceId = userRowArr[0].device_id;
        const [activityRows] = yield (0, db_1.query)(`
            SELECT 
                id, 
                device_id, 
                event_type, 
                payload, 
                timestamp
            FROM activity_log
            WHERE device_id = $1 
            ORDER BY timestamp DESC
            LIMIT 10
        `, [deviceId]);
        const activities = (Array.isArray(activityRows) ? activityRows : []).map((row) => {
            let payload = {};
            try {
                payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : (row.payload || {});
            }
            catch (e) {
                payload = {};
            }
            return {
                id: row.id,
                device_id: row.device_id,
                event_type: row.event_type,
                payload: payload,
                timestamp: row.timestamp,
                displayText: formatActivityDisplay(row.event_type, payload)
            };
        });
        // 2. Calculate total distance traveled from latest GPS locations
        const [locationRows] = yield (0, db_1.query)(`
            SELECT latitude, longitude, timestamp
            FROM location_log
            WHERE device_id = $1
            ORDER BY timestamp DESC
            LIMIT 100
        `, [deviceId]);
        const locRowsArray = Array.isArray(locationRows) ? locationRows : [];
        let totalDistance = 0;
        if (locRowsArray && locRowsArray.length > 1) {
            const { calculateDistance } = yield Promise.resolve().then(() => __importStar(require('../utils/gpsUtils')));
            for (let i = 0; i < locRowsArray.length - 1; i++) {
                const curr = locRowsArray[i];
                const prev = locRowsArray[i + 1];
                if (curr.latitude && curr.longitude && prev.latitude && prev.longitude) {
                    const dist = calculateDistance(Number(curr.latitude), Number(curr.longitude), Number(prev.latitude), Number(prev.longitude));
                    totalDistance += dist;
                }
            }
        }
        // Format distance for display
        const formatDistance = (meters) => {
            if (meters < 1000)
                return `${Math.round(meters)} m`;
            return `${(meters / 1000).toFixed(1)} km`;
        };
        res.status(200).json({
            success: true,
            data: activities,
            summary: {
                totalDistance: totalDistance,
                distanceDisplay: formatDistance(totalDistance),
                latestActivity: activities[0] || null,
                activityCount: activities.length
            }
        });
    }
    catch (error) {
        console.error('[getActivitySummary ERROR]', error);
        res.status(200).json({
            success: true,
            data: [],
            summary: { totalDistance: 0, recentActivities: [] }
        });
    }
});
exports.getActivitySummary = getActivitySummary;
/**
 * Helper function to format activity display text
 */
function formatActivityDisplay(eventType, payload) {
    var _a;
    const distance = (_a = payload === null || payload === void 0 ? void 0 : payload.distance) !== null && _a !== void 0 ? _a : '?';
    const direction = (payload === null || payload === void 0 ? void 0 : payload.direction) || 'N/A';
    const button = (payload === null || payload === void 0 ? void 0 : payload.button) || 'unknown';
    const pattern = (payload === null || payload === void 0 ? void 0 : payload.pattern) || '?';
    const duration_ms = (payload === null || payload === void 0 ? void 0 : payload.duration_ms) || 0;
    const connected = (payload === null || payload === void 0 ? void 0 : payload.connected) || false;
    const signal_strength = (payload === null || payload === void 0 ? void 0 : payload.signal_strength) || 0;
    const detected = (payload === null || payload === void 0 ? void 0 : payload.detected) || 0;
    const step_count = (payload === null || payload === void 0 ? void 0 : payload.step_count) || 0;
    const error_msg = (payload === null || payload === void 0 ? void 0 : payload.error) || 'unknown';
    switch (eventType) {
        case 'obstacle':
            return `🚧 Obstacle: ${distance} cm (${direction})`;
        case 'button_press':
            return `🔔 Button: ${button} pressed`;
        case 'vibration':
            return `📳 Vibration: Pattern ${pattern} (${duration_ms}ms)`;
        case 'gsm_status':
            return `📶 GSM: ${connected ? 'Connected' : 'Disconnected'} (${signal_strength}/31)`;
        case 'water_detected':
            return `💧 Water detected: ${detected ? 'Yes' : 'No'}`;
        case 'walking':
            return `🚶 Walking: ${step_count} steps`;
        case 'idle':
            return `⏸️ Idle`;
        case 'error':
            return `⚠️ Error: ${error_msg}`;
        default:
            return `📝 ${eventType}`;
    }
}
const getWaterDetectorStatus = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _u;
    try {
        // Get current user's device_id
        const userId = (_u = req.user) === null || _u === void 0 ? void 0 : _u.userId;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        const [userRows] = yield (0, db_1.query)('SELECT device_id FROM "user" WHERE user_id = $1', [userId]);
        const userRowArr = userRows;
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(404).json({ success: false, message: 'No device found for user.' });
        }
        const deviceId = userRowArr[0].device_id;
        // Get latest water detector status ONLY for THIS user's device
        const [rows] = yield (0, db_1.query)(`
            SELECT wd.water_id, wd.device_id, wd.detected, wd.sensor_value, wd.sensitivity_level, wd.timestamp, d.serial_number
            FROM water_detector_status wd
            JOIN device d ON wd.device_id = d.device_id
            WHERE wd.device_id = $1 AND wd.timestamp = (
                SELECT MAX(timestamp) FROM water_detector_status WHERE device_id = $1
            )
            LIMIT 1
        `, [deviceId]);
        const mappedRows = rows.map((row) => {
            var _a, _b, _c, _d;
            return (Object.assign(Object.assign({}, row), { detected: (_a = row.detected) !== null && _a !== void 0 ? _a : 0, sensor_value: (_b = row.sensor_value) !== null && _b !== void 0 ? _b : null, sensitivity_level: (_c = row.sensitivity_level) !== null && _c !== void 0 ? _c : 500, timestamp: (_d = row.timestamp) !== null && _d !== void 0 ? _d : null }));
        });
        res.status(200).json({ success: true, data: mappedRows });
    }
    catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch water detector status', error: error instanceof Error ? error.message : error });
    }
});
exports.getWaterDetectorStatus = getWaterDetectorStatus;
/**
 * Get current and historical obstacle detection status
 * Shows distance, direction, and severity of obstacles detected
 */
const getObstacleStatus = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _v;
    try {
        const userId = (_v = req.user) === null || _v === void 0 ? void 0 : _v.userId;
        if (!userId) {
            return res.status(200).json({ success: true, current: null, history: [] });
        }
        const [userRows] = yield (0, db_1.query)('SELECT device_id FROM "user" WHERE user_id = $1', [userId]);
        const userRowArr = userRows;
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(200).json({ success: true, current: null, history: [] });
        }
        const deviceId = userRowArr[0].device_id;
        // Get current obstacle status from device_status table
        const [statusRows] = yield (0, db_1.query)(`SELECT obstacle_distance, obstacle_severity, updated_at FROM device_status WHERE device_id = $1`, [deviceId]);
        let currentStatus = null;
        if (Array.isArray(statusRows) && statusRows.length > 0) {
            currentStatus = statusRows[0];
        }
        // Get recent obstacle events from sensor_log
        const [historyRows] = yield (0, db_1.query)(`
            SELECT 
                sl.sens_log_id as id, 
                sl.device_id, 
                d.serial_number,
                sl.sensor_type as event_type, 
                sl.sensor_value as payload, 
                sl.timestamp
            FROM sensor_log sl
            JOIN device d ON sl.device_id = d.device_id
            WHERE sl.device_id = ? AND sl.sensor_type = 'obstacle'
            ORDER BY sl.timestamp DESC
            LIMIT 50
        `, [deviceId]);
        const history = historyRows.map((row) => {
            var _a, _b;
            let payload = {};
            try {
                payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : (row.payload || {});
            }
            catch (e) {
                payload = {};
            }
            return {
                id: row.id,
                device_id: row.device_id,
                serial_number: row.serial_number,
                event_type: row.event_type,
                distance: (_a = payload === null || payload === void 0 ? void 0 : payload.distance) !== null && _a !== void 0 ? _a : 0,
                direction: (_b = payload === null || payload === void 0 ? void 0 : payload.direction) !== null && _b !== void 0 ? _b : null,
                timestamp: row.timestamp
            };
        });
        res.status(200).json({
            success: true,
            current: currentStatus,
            history: history
        });
    }
    catch (error) {
        console.error('[getObstacleStatus ERROR]', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch obstacle status',
            error: error instanceof Error ? error.message : error
        });
    }
});
exports.getObstacleStatus = getObstacleStatus;
// ============================================================
// USER ACCOUNT ACTIVITY ENDPOINTS
// ============================================================
/**
 * Get user activity summary - latest user account action
 * For the Recent Activity card header
 */
const getUserActivitySummary = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _w;
    try {
        const userId = (_w = req.user) === null || _w === void 0 ? void 0 : _w.userId;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        const [rows] = yield (0, db_1.query)(`SELECT action_type, payload, timestamp 
             FROM user_activity_log 
             WHERE user_id = $1 
             ORDER BY timestamp DESC 
             LIMIT 1`, [userId]);
        const activities = rows;
        if (activities.length === 0) {
            return res.status(200).json({
                success: true,
                data: {
                    action_type: null,
                    timestamp: null,
                    message: 'No recent activity'
                }
            });
        }
        const latest = activities[0];
        const actionMessages = {
            'login': 'Logged in',
            'logout': 'Logged out',
            'register': 'Created account',
            'verifyEmail': 'Verified email',
            'changePassword': 'Changed password',
            'resetPassword': 'Reset password',
            'forgotPassword': 'Requested password reset',
            'profile_updated': 'Updated profile',
            'avatar_changed': 'Changed avatar',
            'relationship_updated': 'Updated relationship',
            'blind_profile_updated': 'Updated blind profile',
            'emergency_alert_triggered': 'Triggered emergency alert'
        };
        res.status(200).json({
            success: true,
            data: {
                action_type: latest.action_type,
                message: actionMessages[latest.action_type] || latest.action_type,
                timestamp: latest.timestamp,
                payload: latest.payload
            }
        });
    }
    catch (error) {
        console.error('[getUserActivitySummary ERROR]', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch user activity summary',
            error: error instanceof Error ? error.message : error
        });
    }
});
exports.getUserActivitySummary = getUserActivitySummary;
/**
 * Get user activity log - list of recent user account actions
 * For the Recent Activity card list
 */
const getUserActivityLog = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _x;
    try {
        const userId = (_x = req.user) === null || _x === void 0 ? void 0 : _x.userId;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        const limit = parseInt(req.query.limit) || 10;
        const offset = parseInt(req.query.offset) || 0;
        const [rows] = yield (0, db_1.query)(`SELECT id, action_type, payload, timestamp 
             FROM user_activity_log 
             WHERE user_id = $1 
             ORDER BY timestamp DESC 
             LIMIT $2 OFFSET $3`, [userId, limit, offset]);
        const activities = rows;
        const actionMessages = {
            'login': 'Logged in',
            'logout': 'Logged out',
            'register': 'Created account',
            'verifyEmail': 'Verified email',
            'changePassword': 'Changed password',
            'resetPassword': 'Reset password',
            'forgotPassword': 'Requested password reset',
            'profile_updated': 'Updated profile',
            'avatar_changed': 'Changed avatar',
            'relationship_updated': 'Updated relationship',
            'emergency_alert_triggered': 'Triggered emergency alert'
        };
        const formattedActivities = activities.map((activity) => ({
            id: activity.id,
            action_type: activity.action_type,
            message: actionMessages[activity.action_type] || activity.action_type,
            timestamp: activity.timestamp,
            payload: activity.payload
        }));
        res.status(200).json({
            success: true,
            data: formattedActivities,
            count: formattedActivities.length
        });
    }
    catch (error) {
        console.error('[getUserActivityLog ERROR]', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch user activity log',
            error: error instanceof Error ? error.message : error
        });
    }
});
exports.getUserActivityLog = getUserActivityLog;
/**
 * Get device connectivity status
 * Checks last sensor/location activity to determine if device is online
 */
const getDeviceConnectivity = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _y, _z, _0;
    try {
        const userId = (_y = req.user) === null || _y === void 0 ? void 0 : _y.userId;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        // Get user's device
        const [userRows] = yield (0, db_1.query)('SELECT device_id FROM "user" WHERE user_id = $1', [userId]);
        const userRowArr = userRows;
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(404).json({ success: false, message: 'No device assigned' });
        }
        const deviceId = userRowArr[0].device_id;
        // Check last sensor/location activity
        const [lastActivity] = yield (0, db_1.query)(`
            SELECT 
                MAX(CASE 
                    WHEN table_name = 'sensor_log' THEN timestamp 
                END) as last_sensor,
                MAX(CASE 
                    WHEN table_name = 'location_log' THEN timestamp 
                END) as last_location
            FROM (
                SELECT timestamp, 'sensor_log' as table_name FROM sensor_log WHERE device_id = $1
                UNION ALL
                SELECT timestamp, 'location_log' as table_name FROM location_log WHERE device_id = $1
            ) AS combined
        `, [deviceId]);
        const lastActivityData = lastActivity;
        const lastActivityTime = ((_z = lastActivityData === null || lastActivityData === void 0 ? void 0 : lastActivityData[0]) === null || _z === void 0 ? void 0 : _z.last_sensor) || ((_0 = lastActivityData === null || lastActivityData === void 0 ? void 0 : lastActivityData[0]) === null || _0 === void 0 ? void 0 : _0.last_location);
        const isOnline = lastActivityTime
            ? (Date.now() - new Date(lastActivityTime).getTime()) < (5 * 60 * 1000) // 5 minute threshold
            : false;
        const minutesAgo = lastActivityTime
            ? Math.floor((Date.now() - new Date(lastActivityTime).getTime()) / (1000 * 60))
            : null;
        res.status(200).json({
            success: true,
            data: {
                device_id: deviceId,
                is_online: isOnline,
                last_activity: lastActivityTime,
                minutes_since_activity: minutesAgo,
                status_text: isOnline ? 'Online' : `Offline (${minutesAgo} min ago)`
            }
        });
    }
    catch (error) {
        console.error('[getDeviceConnectivity Error]', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch device connectivity',
            error: error instanceof Error ? error.message : error
        });
    }
});
exports.getDeviceConnectivity = getDeviceConnectivity;
