"use strict";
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
exports.deleteLocation = exports.updateLocation = exports.createLocation = exports.getLocationById = exports.getAllLocations = exports.getLocationHistory = exports.getDeviceInfo = exports.getLocationLogs = exports.getLocationHistoryBySerial = exports.getDeviceInfoById = void 0;
const db_1 = require("../utils/db");
const reverseGeocode_1 = require("../utils/reverseGeocode");
const distanceCalculations_1 = require("../utils/distanceCalculations");
const mapboxMapMatching_1 = require("../utils/mapboxMapMatching");
// Smart Filter Configuration
const DISTANCE_THRESHOLD_METERS = 20; // Save if moved > 20 meters
const HEARTBEAT_THRESHOLD_MINUTES = 5; // Force save every 5 minutes
/**
 * Helper: Convert kilometers to meters
 */
const kmToMeters = (km) => km * 1000;
/**
 * Helper: Format logs with timestamp
 */
const formatLog = (emoji, message) => {
    const now = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    return `${now} [INFO]: ${emoji} [server]: ${message}`;
};
const getDeviceInfoById = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0, _1, _2, _3, _4, _5, _6;
    const { deviceId } = req.params;
    if (!deviceId) {
        return res.status(400).json({ error: 'Missing deviceId parameter' });
    }
    try {
        // Get device basic info
        const deviceResult = yield (0, db_1.query)(`SELECT d.device_id, d.serial_number FROM device d
             WHERE d.device_id = $1
             LIMIT 1`, [deviceId]);
        const deviceRows = Array.isArray(deviceResult) ? deviceResult[0] : deviceResult.rows;
        if (!deviceRows || deviceRows.length === 0) {
            return res.status(404).json({ error: 'Device not found' });
        }
        const device = deviceRows[0];
        // Get device status
        try {
            const statusResult = yield (0, db_1.query)(`SELECT * FROM device_status WHERE device_id = $1 LIMIT 1`, [deviceId]);
            const statusRows = Array.isArray(statusResult) ? statusResult[0] : statusResult.rows;
            if (statusRows && statusRows.length > 0) {
                Object.assign(device, statusRows[0]);
            }
        }
        catch (statusErr) {
            console.error(formatLog('⚠️', 'Status data unavailable'));
        }
        // Also attempt to fetch latest location entry for this device (if any)
        try {
            const locResult = yield (0, db_1.query)(`SELECT * FROM location_log WHERE device_id = $1 ORDER BY timestamp DESC LIMIT 1`, [deviceId]);
            const locRows = Array.isArray(locResult) ? locResult[0] : locResult.rows;
            if (Array.isArray(locRows) && locRows.length > 0) {
                const loc = locRows[0];
                // Merge location fields into device response where appropriate
                device.latitude = (_b = (_a = loc.latitude) !== null && _a !== void 0 ? _a : device.latitude) !== null && _b !== void 0 ? _b : null;
                device.longitude = (_d = (_c = loc.longitude) !== null && _c !== void 0 ? _c : device.longitude) !== null && _d !== void 0 ? _d : null;
                device.location_timestamp = (_f = (_e = loc.timestamp) !== null && _e !== void 0 ? _e : device.location_timestamp) !== null && _f !== void 0 ? _f : null;
                device.street_name = (_h = (_g = loc.street_name) !== null && _g !== void 0 ? _g : device.street_name) !== null && _h !== void 0 ? _h : null;
                device.city_name = (_k = (_j = loc.city_name) !== null && _j !== void 0 ? _j : device.city_name) !== null && _k !== void 0 ? _k : null;
                device.place_name = (_m = (_l = loc.place_name) !== null && _l !== void 0 ? _l : device.place_name) !== null && _m !== void 0 ? _m : null;
                device.context_tag = (_p = (_o = loc.context_tag) !== null && _o !== void 0 ? _o : device.context_tag) !== null && _p !== void 0 ? _p : null;
                device.poi_name = (_r = (_q = loc.poi_name) !== null && _q !== void 0 ? _q : device.poi_name) !== null && _r !== void 0 ? _r : null;
                device.poi_type = (_t = (_s = loc.poi_type) !== null && _s !== void 0 ? _s : device.poi_type) !== null && _t !== void 0 ? _t : null;
                device.poi_lat = (_v = (_u = loc.poi_lat) !== null && _u !== void 0 ? _u : device.poi_lat) !== null && _v !== void 0 ? _v : null;
                device.poi_lon = (_x = (_w = loc.poi_lon) !== null && _w !== void 0 ? _w : device.poi_lon) !== null && _x !== void 0 ? _x : null;
                device.poi_distance_km = (_z = (_y = loc.poi_distance_km) !== null && _y !== void 0 ? _y : device.poi_distance_km) !== null && _z !== void 0 ? _z : null;
                device.poi_distance_m = (_1 = (_0 = loc.poi_distance_m) !== null && _0 !== void 0 ? _0 : device.poi_distance_m) !== null && _1 !== void 0 ? _1 : null;
            }
        }
        catch (locErr) {
            console.error(formatLog('⚠️', 'Location data unavailable'));
            // continue without location data
        }
        res.status(200).json(Object.assign(Object.assign({}, device), { street_name: (_2 = device.street_name) !== null && _2 !== void 0 ? _2 : null, place_name: (_3 = device.place_name) !== null && _3 !== void 0 ? _3 : null, context_tag: (_4 = device.context_tag) !== null && _4 !== void 0 ? _4 : null, city_name: (_5 = device.city_name) !== null && _5 !== void 0 ? _5 : null, serial_number: (_6 = device.serial_number) !== null && _6 !== void 0 ? _6 : null }));
    }
    catch (error) {
        console.error(formatLog('❌', 'Device information retrieval failed'));
        return res.status(500).json({ message: 'Failed to fetch device info by id' });
    }
});
exports.getDeviceInfoById = getDeviceInfoById;
const getLocationHistoryBySerial = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { serial_number } = req.params;
    if (!serial_number) {
        return res.status(400).json({ success: false, message: 'Missing serial_number parameter' });
    }
    try {
        // Always join device table to get serial_number
        const sql = `SELECT ll.*, d.serial_number FROM location_log ll LEFT JOIN device d ON ll.device_id = d.device_id WHERE d.serial_number = $1 ORDER BY ll.timestamp DESC LIMIT 100`;
        const [rows] = yield (0, db_1.query)(sql, [serial_number]);
        // Ensure every row has serial_number from device table
        const mapped = rows.map((row) => {
            var _a;
            return (Object.assign(Object.assign({}, row), { serial_number: (_a = row.serial_number) !== null && _a !== void 0 ? _a : null }));
        });
        return res.json({ success: true, data: mapped });
    }
    catch (error) {
        console.error(formatLog('❌', 'Location history retrieval failed'));
        return res.status(500).json({ success: false, message: 'Failed to fetch location history by serial' });
    }
});
exports.getLocationHistoryBySerial = getLocationHistoryBySerial;
// New: Location history filtering endpoint
const getLocationLogs = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    // Query params: startDate, endDate, deviceId, eventType
    const { startDate, endDate, deviceId, eventType } = req.query;
    let queryStr = 'SELECT ll.*, d.serial_number FROM location_log ll LEFT JOIN device d ON ll.device_id = d.device_id WHERE 1=1';
    const params = [];
    if (deviceId) {
        queryStr += ' AND ll.device_id = ?';
        params.push(deviceId);
    }
    if (eventType) {
        queryStr += ' AND ll.event_type = ?';
        params.push(eventType);
    }
    if (startDate && endDate) {
        queryStr += ' AND ll.timestamp BETWEEN ? AND ?';
        params.push(startDate, endDate);
    }
    queryStr += ' ORDER BY ll.timestamp DESC LIMIT 100';
    try {
        const [rows] = yield (0, db_1.query)(queryStr, params);
        res.json({ success: true, data: rows });
    }
    catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch location logs', error });
    }
});
exports.getLocationLogs = getLocationLogs;
// Get latest device info including POI fields
const getDeviceInfo = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _7, _8, _9, _10, _11, _12;
    const userId = (_7 = req.user) === null || _7 === void 0 ? void 0 : _7.userId;
    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized: No userId in token' });
    }
    try {
        // Get device_id for authenticated user
        const [userRows] = yield (0, db_1.query)('SELECT device_id FROM "user" WHERE user_id = $1', [userId]);
        if (!userRows || userRows.length === 0 || !userRows[0].device_id) {
            return res.status(404).json({ message: 'No device found for user' });
        }
        const deviceId = userRows[0].device_id;
        // Get device basic info
        const [deviceRows] = yield (0, db_1.query)(`SELECT d.device_id, d.serial_number FROM device d WHERE d.device_id = $1 LIMIT 1`, [deviceId]);
        if (!deviceRows || deviceRows.length === 0) {
            return res.status(404).json({ error: 'Device not found' });
        }
        const device = deviceRows[0];
        // Get device status
        try {
            const [statusRows] = yield (0, db_1.query)(`SELECT * FROM device_status WHERE device_id = $1 LIMIT 1`, [deviceId]);
            if (statusRows && statusRows.length > 0) {
                Object.assign(device, statusRows[0]);
            }
        }
        catch (statusErr) {
            console.error(formatLog('⚠️', 'Status data unavailable'));
        }
        // Get latest location
        try {
            const [locRows] = yield (0, db_1.query)(`SELECT latitude, longitude, altitude, speed, heading, accuracy, signal_strength, 
                        street_name, place_name, context_tag, city_name, timestamp 
                 FROM location_log WHERE device_id = $1 ORDER BY timestamp DESC LIMIT 1`, [deviceId]);
            if (locRows && locRows.length > 0) {
                Object.assign(device, locRows[0]);
            }
        }
        catch (locErr) {
            console.error(formatLog('⚠️', 'Location data unavailable'));
        }
        res.status(200).json(Object.assign(Object.assign({}, device), { street_name: (_8 = device.street_name) !== null && _8 !== void 0 ? _8 : null, place_name: (_9 = device.place_name) !== null && _9 !== void 0 ? _9 : null, context_tag: (_10 = device.context_tag) !== null && _10 !== void 0 ? _10 : null, city_name: (_11 = device.city_name) !== null && _11 !== void 0 ? _11 : null, serial_number: (_12 = device.serial_number) !== null && _12 !== void 0 ? _12 : null }));
    }
    catch (error) {
        console.error('[getDeviceInfo Error]', error);
        return res.status(500).json({ message: 'Failed to fetch device info' });
    }
});
exports.getDeviceInfo = getDeviceInfo;
const getLocationHistory = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _13;
    const userId = (_13 = req.user) === null || _13 === void 0 ? void 0 : _13.userId;
    if (!userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized: No userId in token' });
    }
    try {
        // Get device_id for authenticated user
        const [userRows] = yield (0, db_1.query)('SELECT device_id FROM "user" WHERE user_id = $1', [userId]);
        if (!userRows || userRows.length === 0 || !userRows[0].device_id) {
            return res.status(404).json({ success: false, message: 'No device found for user' });
        }
        const deviceId = userRows[0].device_id;
        const sql = `SELECT * FROM location_log WHERE device_id = $1 ORDER BY timestamp DESC LIMIT 100`;
        const [rows] = yield (0, db_1.query)(sql, [deviceId]);
        return res.json({ success: true, data: rows });
    }
    catch (error) {
        console.error(formatLog('❌', 'Location history retrieval failed'));
        return res.status(500).json({ success: false, message: 'Failed to fetch location history' });
    }
});
exports.getLocationHistory = getLocationHistory;
// TODO: integrate with IoT device data stream
const getAllLocations = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const [rows] = yield (0, db_1.query)('SELECT * FROM location');
        res.json(rows);
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.getAllLocations = getAllLocations;
const getLocationById = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { id } = req.params;
        const [rows] = yield (0, db_1.query)('SELECT * FROM location WHERE location_id = $1', [id]);
        const locations = rows;
        if (locations.length === 0)
            return res.status(404).json({ message: 'Location not found' });
        res.json(locations[0]);
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.getLocationById = getLocationById;
const createLocation = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _14, _15, _16, _17, _18, _19, _20, _21, _22, _23, _24, _25, _26, _27, _28, _29, _30, _31, _32, _33, _34, _35, _36, _37, _38;
    try {
        // STEP 1: Validate input
        const { device_id, latitude, longitude, altitude, speed, heading, accuracy, signal_strength, street_name, city_name, place_name, context_tag, timestamp } = req.body;
        if (!device_id || latitude === undefined || longitude === undefined) {
            return res.status(400).json({ message: 'Missing required location fields' });
        }
        // STEP 2: Fetch serial number
        let serial_number = null;
        try {
            const deviceResult = yield (0, db_1.query)('SELECT serial_number FROM device WHERE device_id = $1', [device_id]);
            // Support both tuple and object return formats
            const deviceRows = Array.isArray(deviceResult) ? deviceResult[0] : deviceResult.rows;
            if (deviceRows && deviceRows.length > 0) {
                serial_number = (_14 = deviceRows[0].serial_number) !== null && _14 !== void 0 ? _14 : null;
            }
        }
        catch (err) {
            console.error(formatLog('⚠️', 'Serial number lookup failed'));
            serial_number = null;
        }
        // ============================================
        // STEP 3: SMART FILTER - Decide if we should save
        // ============================================
        let shouldSave = true; // Default: save (first location ever)
        let distanceMoved_m = 0;
        let minutesSinceLast = 0;
        let filterReason = 'First location';
        try {
            // Get the last location for this device
            const lastResult = yield (0, db_1.query)(`SELECT latitude, longitude, timestamp 
                 FROM location_log 
                 WHERE device_id = $1 
                 ORDER BY timestamp DESC 
                 LIMIT 1`, [device_id]);
            // Support both tuple and object return formats
            const lastRows = Array.isArray(lastResult) ? lastResult[0] : lastResult.rows;
            if (lastRows && lastRows.length > 0) {
                const lastLog = lastRows[0];
                // Calculate distance moved (in meters)
                const distanceKm = (0, distanceCalculations_1.haversineDistance)(parseFloat(lastLog.latitude), parseFloat(lastLog.longitude), latitude, longitude);
                distanceMoved_m = kmToMeters(distanceKm);
                // Calculate time elapsed (in minutes)
                const now = new Date();
                const lastTime = new Date(lastLog.timestamp);
                minutesSinceLast = (now.getTime() - lastTime.getTime()) / 1000 / 60;
                // DECISION: Save if moved OR heartbeat triggered
                if (distanceMoved_m >= DISTANCE_THRESHOLD_METERS ||
                    minutesSinceLast >= HEARTBEAT_THRESHOLD_MINUTES) {
                    shouldSave = true;
                    filterReason =
                        distanceMoved_m >= DISTANCE_THRESHOLD_METERS
                            ? `Movement detected (${distanceMoved_m.toFixed(1)}m)`
                            : `Heartbeat (${minutesSinceLast.toFixed(1)}min elapsed)`;
                }
                else {
                    shouldSave = false;
                    filterReason = `Too close & recent (${distanceMoved_m.toFixed(1)}m, ${minutesSinceLast.toFixed(2)}min)`;
                }
            }
        }
        catch (filterErr) {
            console.error(formatLog('⚠️', 'Smart filter processing failed'));
            shouldSave = true; // Default to save on error
        }
        // Log the filter decision
        if (!shouldSave) {
            console.log(formatLog('⏩', 'Location data filtered'));
        }
        // ============================================
        // STEP 4: CONDITIONAL GEOCODING (Only if saving)
        // ============================================
        let finalStreet = street_name;
        let finalCity = city_name;
        let finalPlace = place_name;
        let finalContext = context_tag;
        let finalBarangay = (_15 = req.body.barangay) !== null && _15 !== void 0 ? _15 : null;
        let poi_name = null, poi_type = null, poi_distance_km = null, poi_distance_m = null, poi_lat = null, poi_lon = null;
        if (shouldSave) {
            // Only run expensive geocoding if we're actually saving
            try {
                const geo = yield (0, reverseGeocode_1.reverseGeocodeNominatim)(latitude, longitude);
                finalStreet = finalStreet || geo.street_name || 'Unknown Street';
                finalCity = finalCity || geo.city_name;
                finalPlace = finalPlace || geo.place_name;
                finalContext = finalContext || geo.context_tag;
                finalBarangay = finalBarangay || geo.barangay || null;
                // Get POI data
                let nearestPOI = null;
                if (!geo.poi_name) {
                    nearestPOI = yield (0, reverseGeocode_1.findNearestPOI)(latitude, longitude, 2000);
                    if (!nearestPOI) {
                        nearestPOI = yield (0, reverseGeocode_1.findNearestPOI)(latitude, longitude, 20000);
                    }
                }
                if (nearestPOI) {
                    poi_name = nearestPOI.poi_name;
                    poi_type = nearestPOI.poi_type;
                    poi_distance_km = nearestPOI.poi_distance_km;
                    poi_distance_m = nearestPOI.poi_distance_m;
                    poi_lat = nearestPOI.poi_lat;
                    poi_lon = nearestPOI.poi_lon;
                }
                else {
                    poi_name = geo.poi_name || 'No POI found';
                    poi_type = geo.poi_type || 'none';
                    poi_distance_km = -1;
                    poi_distance_m = -1;
                    poi_lat = null;
                    poi_lon = null;
                }
                console.log(formatLog('📍', 'Location data enriched'));
            }
            catch (geoErr) {
                console.error(formatLog('⚠️', 'Location enrichment partial'));
                // Continue with partial data
                finalStreet = finalStreet || 'Unknown Street';
            }
        }
        else {
            // Skipping geocoding - use null/placeholder values
            console.log(formatLog('ℹ️', 'Location processing optimized'));
        }
        // ============================================
        // STEP 5: BUILD LOCATION OBJECT
        // ============================================
        // Ensure timestamp is never undefined or null
        const finalTimestamp = timestamp && typeof timestamp === 'string' && timestamp.trim() !== ''
            ? timestamp
            : new Date().toISOString();
        const location = {
            device_id,
            serial_number: serial_number !== null && serial_number !== void 0 ? serial_number : null,
            latitude,
            longitude,
            altitude: altitude !== null && altitude !== void 0 ? altitude : null,
            speed: speed !== null && speed !== void 0 ? speed : null,
            heading: heading !== null && heading !== void 0 ? heading : null,
            accuracy: accuracy !== null && accuracy !== void 0 ? accuracy : null,
            signal_strength: signal_strength !== null && signal_strength !== void 0 ? signal_strength : null,
            street_name: finalStreet !== null && finalStreet !== void 0 ? finalStreet : null,
            barangay: finalBarangay !== null && finalBarangay !== void 0 ? finalBarangay : null,
            city_name: finalCity !== null && finalCity !== void 0 ? finalCity : null,
            place_name: finalPlace !== null && finalPlace !== void 0 ? finalPlace : null,
            context_tag: finalContext !== null && finalContext !== void 0 ? finalContext : null,
            timestamp: finalTimestamp,
            poi_name: poi_name !== null && poi_name !== void 0 ? poi_name : null,
            poi_type: poi_type !== null && poi_type !== void 0 ? poi_type : null,
            poi_distance_m: poi_distance_m !== null && poi_distance_m !== void 0 ? poi_distance_m : null,
            poi_distance_km: poi_distance_km !== null && poi_distance_km !== void 0 ? poi_distance_km : null,
            poi_lat: poi_lat !== null && poi_lat !== void 0 ? poi_lat : null,
            poi_lon: poi_lon !== null && poi_lon !== void 0 ? poi_lon : null,
            poi_distance: poi_distance_km !== null && poi_distance_km !== void 0 ? poi_distance_km : null
        };
        // ============================================
        // STEP 6: CONDITIONAL DATABASE INSERT
        // ============================================
        let insertId = null;
        if (shouldSave) {
            try {
                const insertQuery = `
                    INSERT INTO location_log (
                        device_id, serial_number, latitude, longitude, altitude, speed, heading, accuracy,
                        signal_strength, street_name, barangay, city_name, place_name, context_tag,
                        poi_name, poi_type, poi_distance_m, poi_distance_km, poi_lat, poi_lon,
                        timestamp
                    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
                `;
                // Sanitize all values to convert undefined to null (PostgreSQL requirement)
                const insertValues = [
                    (_16 = location.device_id) !== null && _16 !== void 0 ? _16 : null,
                    (_17 = location.serial_number) !== null && _17 !== void 0 ? _17 : null,
                    (_18 = location.latitude) !== null && _18 !== void 0 ? _18 : null,
                    (_19 = location.longitude) !== null && _19 !== void 0 ? _19 : null,
                    (_20 = location.altitude) !== null && _20 !== void 0 ? _20 : null,
                    (_21 = location.speed) !== null && _21 !== void 0 ? _21 : null,
                    (_22 = location.heading) !== null && _22 !== void 0 ? _22 : null,
                    (_23 = location.accuracy) !== null && _23 !== void 0 ? _23 : null,
                    (_24 = location.signal_strength) !== null && _24 !== void 0 ? _24 : null,
                    (_25 = location.street_name) !== null && _25 !== void 0 ? _25 : null,
                    (_26 = location.barangay) !== null && _26 !== void 0 ? _26 : null,
                    (_27 = location.city_name) !== null && _27 !== void 0 ? _27 : null,
                    (_28 = location.place_name) !== null && _28 !== void 0 ? _28 : null,
                    (_29 = location.context_tag) !== null && _29 !== void 0 ? _29 : null,
                    (_30 = location.poi_name) !== null && _30 !== void 0 ? _30 : null,
                    (_31 = location.poi_type) !== null && _31 !== void 0 ? _31 : null,
                    (_32 = location.poi_distance_m) !== null && _32 !== void 0 ? _32 : null,
                    (_33 = location.poi_distance_km) !== null && _33 !== void 0 ? _33 : null,
                    (_34 = location.poi_lat) !== null && _34 !== void 0 ? _34 : null,
                    (_35 = location.poi_lon) !== null && _35 !== void 0 ? _35 : null,
                    (_36 = location.timestamp) !== null && _36 !== void 0 ? _36 : null
                ];
                const result = yield (0, db_1.query)(insertQuery, insertValues);
                insertId = result.insertId || null;
                console.log(formatLog('✓', 'Location data saved successfully'));
                // Emit socket.io event for real-time updates to frontend
                try {
                    const io = (_37 = req.app) === null || _37 === void 0 ? void 0 : _37.get('io');
                    if (io) {
                        const eventData = {
                            device_id: location.device_id,
                            serial_number: location.serial_number,
                            latitude: location.latitude,
                            longitude: location.longitude,
                            altitude: location.altitude,
                            speed: location.speed,
                            heading: location.heading,
                            accuracy: location.accuracy,
                            signal_strength: location.signal_strength,
                            street_name: location.street_name,
                            city_name: location.city_name,
                            place_name: location.place_name,
                            context_tag: location.context_tag,
                            poi_name: location.poi_name,
                            poi_type: location.poi_type,
                            poi_distance_km: location.poi_distance_km,
                            poi_distance_m: location.poi_distance_m,
                            timestamp: location.timestamp
                        };
                        io.emit('location_update', eventData);
                        console.log(formatLog('📡', `Socket.io event emitted for device ${location.serial_number}`));
                    }
                }
                catch (socketErr) {
                    console.warn(formatLog('⚠️', 'Failed to emit socket.io event'));
                }
            }
            catch (insertErr) {
                console.error(formatLog('❌', 'Location data save failed'));
                throw insertErr;
            }
        }
        else {
            console.log(formatLog('⏩', 'Location update skipped'));
        }
        // ============================================
        // STEP 6.3: UPDATE DEVICE HEARTBEAT (NEW - POWER CONTROL)
        // ============================================
        // Update device power control with heartbeat to track online status
        try {
            const now = new Date();
            const [existingPower] = yield (0, db_1.query)('SELECT device_id FROM device_power_control WHERE device_id = $1', [device_id]);
            const existingPowerArray = existingPower;
            if (!existingPowerArray || existingPowerArray.length === 0) {
                // Initialize power control if not exists
                yield (0, db_1.query)('INSERT INTO device_power_control (device_id, power_status, last_heartbeat, is_online) VALUES ($1, $2, $3, $4)', [device_id, 'ON', now, 1]);
                console.log(formatLog('⚡', 'Power control initialized for device'));
            }
            else {
                // Update existing heartbeat and online status
                yield (0, db_1.query)('UPDATE device_power_control SET last_heartbeat = $1, is_online = 1 WHERE device_id = $2', [now, device_id]);
            }
        }
        catch (heartbeatErr) {
            console.warn(formatLog('⚠️', 'Failed to update device heartbeat'));
            // Don't fail location request if heartbeat update fails
        }
        // ============================================
        // STEP 6.5: CREATE ACTIVITY EVENT FROM SPEED (NEW)
        // ============================================
        // If location was saved, generate activity event based on GPS speed
        if (shouldSave) {
            try {
                // Convert speed from km/h to m/s
                const speedKmh = speed !== null && speed !== void 0 ? speed : 0;
                const speedMs = speedKmh / 3.6;
                // Classify activity based on speed thresholds
                let activityType = 'idle';
                if (speedMs > 0.5)
                    activityType = 'walking';
                if (speedMs >= 3.0)
                    activityType = 'running';
                // Only create activity if speed suggests movement (avoid spam from stationary)
                if (speedMs >= 0.2) { // Noise threshold: ignore speeds below 0.2 m/s
                    // Check smart filter to avoid duplicate events
                    const { shouldSave: shouldSaveActivity } = yield (() => __awaiter(void 0, void 0, void 0, function* () {
                        try {
                            const sensorEventTypes = ['obstacle', 'vibration', 'button_press', 'gsm_status', 'water_detected', 'dark_detected', 'light_detected'];
                            const isUserMovement = !sensorEventTypes.includes(activityType);
                            const table = isUserMovement ? 'activity_log' : 'sensor_log';
                            const typeColumn = isUserMovement ? 'event_type' : 'sensor_type';
                            const [lastRows] = yield (0, db_1.query)(`SELECT ${typeColumn} as event_type, timestamp FROM ${table} 
                                 WHERE device_id = $1 
                                 ORDER BY timestamp DESC LIMIT 1`, [device_id]);
                            if (!lastRows || lastRows.length === 0) {
                                return { shouldSave: true, reason: 'First activity' };
                            }
                            const lastEvent = lastRows[0].event_type;
                            const lastTime = new Date(lastRows[0].timestamp).getTime();
                            const now = new Date().getTime();
                            const secondsSince = (now - lastTime) / 1000;
                            const DEBOUNCE_SECONDS = 2;
                            // Same event within debounce window? Skip
                            if (lastEvent === activityType && secondsSince < DEBOUNCE_SECONDS) {
                                return { shouldSave: false, reason: `Debounce: same event within ${secondsSince.toFixed(1)}s` };
                            }
                            return { shouldSave: true, reason: 'Activity changed or debounce expired' };
                        }
                        catch (err) {
                            console.error(formatLog('⚠️', 'Activity filter error'));
                            return { shouldSave: true, reason: 'Filter error - saving as fallback' };
                        }
                    }))();
                    if (shouldSaveActivity) {
                        // Insert activity event
                        try {
                            yield (0, db_1.query)(`INSERT INTO activity_log (device_id, event_type, payload, timestamp) VALUES ($1, $2, $3, $4)`, [
                                device_id,
                                activityType,
                                JSON.stringify({ speed: speedKmh, speed_ms: speedMs }),
                                new Date()
                            ]);
                            console.log(formatLog('✓', `Activity created: ${activityType} (${speedKmh.toFixed(1)} km/h)`));
                            // Emit socket event for real-time dashboard
                            const io = (_38 = req.app) === null || _38 === void 0 ? void 0 : _38.get('io');
                            if (io) {
                                io.emit('activity_update', {
                                    device_id,
                                    serial_number,
                                    event_type: activityType,
                                    payload: { speed: speedKmh, speed_ms: speedMs },
                                    timestamp: new Date().toISOString()
                                });
                            }
                        }
                        catch (activityErr) {
                            console.error(formatLog('⚠️', 'Activity creation failed'));
                            // Don't throw - location already saved, activity failure shouldn't block
                        }
                    }
                    else {
                        console.log(formatLog('⏩', 'Activity debounced'));
                    }
                }
                else {
                    console.log(formatLog('ℹ️', `Speed too low (${speedMs.toFixed(2)} m/s) - ignoring`));
                }
            }
            catch (activityErr) {
                console.error(formatLog('⚠️', 'Activity classification error'));
                // Continue - don't fail location just because activity failed
            }
        }
        // ============================================
        // STEP 7: GET WAYPOINTS VIA MAP MATCHING
        // ============================================
        let waypoints = [{
                latitude,
                longitude,
                distance: 0,
                bearing: 0
            }];
        try {
            // Get previous location for context
            let prevLat;
            let prevLng;
            try {
                const prevResult = yield (0, db_1.query)(`SELECT latitude, longitude FROM location_log 
                     WHERE device_id = $1 
                     ORDER BY timestamp DESC 
                     LIMIT 1`, [device_id]);
                const prevRows = Array.isArray(prevResult) ? prevResult[0] : prevResult.rows;
                if (prevRows && prevRows.length > 0) {
                    prevLat = parseFloat(prevRows[0].latitude);
                    prevLng = parseFloat(prevRows[0].longitude);
                }
            }
            catch (prevErr) {
                console.warn(formatLog('⚠️', 'Could not fetch previous location for context'));
            }
            // Call Mapbox Map Matching to snap to roads
            waypoints = yield (0, mapboxMapMatching_1.getMapMatchedWaypoints)(latitude, longitude, prevLat, prevLng);
            console.log(formatLog('🛣️', `Map Matched: ${waypoints.length} waypoints extracted`));
        }
        catch (waypointErr) {
            console.error(formatLog('⚠️', 'Map Matching failed, using single point'));
            waypoints = [{
                    latitude,
                    longitude,
                    distance: 0,
                    bearing: 0
                }];
        }
        // ============================================
        // STEP 8: SOCKET.IO EMIT (ALWAYS RUNS)
        // ============================================
        if (device_id && latitude && longitude) {
            const io = req.app.get('io');
            if (io) {
                io.emit('location_update', {
                    device_id,
                    serial_number,
                    latitude,
                    longitude,
                    waypoints,
                    street_name: finalStreet || 'Updating...',
                    city_name: finalCity || '...',
                    place_name: finalPlace,
                    context_tag: finalContext,
                    timestamp: timestamp || new Date().toISOString(),
                    poi_name,
                    poi_type,
                    poi_distance_km,
                    poi_distance_m,
                    poi_lat,
                    poi_lon,
                    _is_saved: shouldSave,
                    _filter_reason: filterReason
                });
                console.log(formatLog('📡', `Location update transmitted with ${waypoints.length} waypoints`));
            }
        }
        // ============================================
        // STEP 8: RETURN RESPONSE
        // ============================================
        return res.status(201).json({
            message: shouldSave ? 'Location saved' : 'Location received (not saved)',
            log_id: insertId,
            saved: shouldSave,
            device_id,
            latitude,
            longitude,
            _debug: {
                shouldSave,
                distanceMoved_m: `${distanceMoved_m.toFixed(1)}m`,
                minutesSinceLast: `${minutesSinceLast.toFixed(2)}min`,
                reason: filterReason,
                geocodingSkipped: !shouldSave
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Location request processing failed'));
        return res.status(500).json({
            message: 'Database error',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});
exports.createLocation = createLocation;
const updateLocation = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { id } = req.params;
        const location = req.body;
        const [result] = yield (0, db_1.query)('UPDATE location SET $1 WHERE location_id = $2', [location, id]);
        const updateResult = result;
        if (updateResult.affectedRows === 0)
            return res.status(404).json({ message: 'Location not found' });
        res.json(Object.assign({ location_id: id }, location));
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.updateLocation = updateLocation;
const deleteLocation = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { id } = req.params;
        const [result] = yield (0, db_1.query)('DELETE FROM location WHERE location_id = $1', [id]);
        const deleteResult = result;
        if (deleteResult.affectedRows === 0)
            return res.status(404).json({ message: 'Location not found' });
        res.json({ message: 'Location deleted' });
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.deleteLocation = deleteLocation;
