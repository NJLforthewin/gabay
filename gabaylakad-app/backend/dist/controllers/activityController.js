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
exports.createActivityLog = exports.getActivityLogs = void 0;
const db_1 = require("../utils/db");
const smartFilters_1 = require("../utils/smartFilters");
const reflectorController_1 = require("./reflectorController");
const formatLog = (emoji, message) => {
    const now = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    return `${now} [INFO]: ${emoji} [server]: ${message}`;
};
function updateDeviceStatus(device_id, event_type, payload) {
    var _a, _b, _c, _d, _e, _f;
    return __awaiter(this, void 0, void 0, function* () {
        try {
            let updateFields = {};
            switch (event_type) {
                case 'obstacle':
                    // Calculate severity based on distance (in cm)
                    const distance = (_a = payload === null || payload === void 0 ? void 0 : payload.distance) !== null && _a !== void 0 ? _a : 0;
                    let severity = 'normal';
                    if (distance < 20)
                        severity = 'critical';
                    else if (distance < 50)
                        severity = 'high';
                    else if (distance < 100)
                        severity = 'medium';
                    updateFields = {
                        obstacle_distance: distance,
                        obstacle_severity: severity,
                        updated_at: new Date()
                    };
                    break;
                case 'button_press':
                    updateFields = {
                        button_action: (_b = payload === null || payload === void 0 ? void 0 : payload.button) !== null && _b !== void 0 ? _b : null,
                        updated_at: new Date()
                    };
                    break;
                case 'vibration':
                    updateFields = {
                        vibration_pattern: (_c = payload === null || payload === void 0 ? void 0 : payload.pattern) !== null && _c !== void 0 ? _c : null,
                        vibration_duration: (_d = payload === null || payload === void 0 ? void 0 : payload.duration_ms) !== null && _d !== void 0 ? _d : null,
                        updated_at: new Date()
                    };
                    break;
                case 'gsm_status':
                    updateFields = {
                        gsm_connected: (payload === null || payload === void 0 ? void 0 : payload.connected) ? 1 : 0,
                        gsm_signal_strength: (_e = payload === null || payload === void 0 ? void 0 : payload.signal_strength) !== null && _e !== void 0 ? _e : null,
                        updated_at: new Date()
                    };
                    break;
                case 'water_detected':
                    updateFields = {
                        water_detected: (payload === null || payload === void 0 ? void 0 : payload.detected) ? 1 : 0,
                        water_sensor_value: (_f = payload === null || payload === void 0 ? void 0 : payload.sensor_value) !== null && _f !== void 0 ? _f : null,
                        updated_at: new Date()
                    };
                    break;
                default:
                    return; // No status update for other event types
            }
            if (Object.keys(updateFields).length > 0) {
                // Use INSERT ... ON DUPLICATE KEY UPDATE to handle new devices
                const setClause = Object.keys(updateFields)
                    .map(key => `${key} = ?`)
                    .join(', ');
                const values = Object.values(updateFields);
                yield (0, db_1.query)(`INSERT INTO device_status (device_id, ${Object.keys(updateFields).join(', ')})
         VALUES ($1, ${Object.keys(updateFields).map((_, i) => '$' + (i + 2)).join(', ')})
         ON DUPLICATE KEY UPDATE ${Object.keys(updateFields).map((key, i) => `${key} = $${i + Object.keys(updateFields).length + 2}`).join(', ')}`, [device_id, ...values, ...values]);
                console.log(formatLog('✅', 'Device status updated'));
            }
        }
        catch (error) {
            console.error(formatLog('⚠️', 'Device status update failed'));
            // Don't throw - this shouldn't block activity logging
        }
    });
}
const getActivityLogs = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    console.log(formatLog('📊', 'Activity logs requested'));
    try {
        const { startDate, endDate, deviceId, serial_number, eventType } = req.query;
        // Get device_id from authenticated user if not provided
        let device_id = deviceId;
        if (!device_id && req.user) {
            device_id = req.user.device_id;
        }
        let queryStr = 'SELECT al.* FROM activity_log al';
        const params = [];
        if (serial_number) {
            queryStr += ' JOIN device d ON al.device_id = d.device_id WHERE d.serial_number = $1';
            params.push(serial_number);
        }
        else if (device_id) {
            queryStr += ' WHERE al.device_id = $1';
            params.push(device_id);
        }
        else {
            // No device specified, return empty
            return res.json({ success: true, data: [] });
        }
        if (eventType) {
            queryStr += ' AND al.event_type = $' + (params.length + 1);
            params.push(eventType);
        }
        if (startDate && endDate) {
            queryStr += ' AND DATE(al.timestamp) BETWEEN $' + (params.length + 1) + ' AND $' + (params.length + 2);
            params.push(startDate, endDate);
        }
        queryStr += ' ORDER BY al.timestamp DESC LIMIT 100';
        const [rows] = yield (0, db_1.query)(queryStr, params);
        res.json({ success: true, data: rows });
    }
    catch (error) {
        console.error(formatLog('❌', 'Activity logs retrieval failed'));
        res.status(500).json({
            success: false,
            message: 'Failed to fetch activity logs',
            error: (error && typeof error === 'object' && 'message' in error) ? error.message : String(error)
        });
    }
});
exports.getActivityLogs = getActivityLogs;
const createActivityLog = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const { device_id, event_type, payload } = req.body;
        if (!device_id || !event_type) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: device_id, event_type'
            });
        }
        // ❌ REJECT night reflector events from activity_log
        // Night reflector events (dark_detected, light_detected) are handled by reflectorController
        if (event_type === 'dark_detected' || event_type === 'light_detected') {
            // Delegate to reflectorController to save to night_reflector_status table
            const saved = yield (0, reflectorController_1.saveNightReflectorEvent)(device_id, event_type, payload);
            return res.status(201).json({
                success: true,
                message: saved ? 'Night reflector event stored' : 'Night reflector event received (storage failed)',
                event_type,
                device_id
            });
        }
        const [deviceRows] = yield (0, db_1.query)('SELECT serial_number FROM device WHERE device_id = $1', [device_id !== undefined ? device_id : null]);
        const deviceRowsArray = Array.isArray(deviceRows) ? deviceRows : [];
        const serial_number = Array.isArray(deviceRowsArray) && deviceRowsArray.length > 0 ? (((_a = deviceRowsArray[0]) === null || _a === void 0 ? void 0 : _a.serial_number) || null) : null;
        // ✅ SMART FILTER: Debounce duplicate events
        const { shouldSave, reason, lastEventTime } = yield (0, smartFilters_1.shouldSaveActivity)(device_id, event_type);
        if (!shouldSave) {
            console.log(formatLog('⏩', 'Activity data filtered'));
        }
        // ✅ ALWAYS emit socket event (real-time dashboard needs to know)
        const io = req.app.get('io');
        let parsedPayload = {};
        try {
            parsedPayload = typeof payload === 'string' ? JSON.parse(payload) : (payload || {});
        }
        catch (e) {
            parsedPayload = {};
        }
        if (io) {
            io.emit('sensor_log', {
                id: undefined,
                device_id,
                serial_number: serial_number || null,
                event_type,
                details: JSON.stringify(parsedPayload),
                timestamp: new Date().toISOString()
            });
            console.log(formatLog('📡', 'Activity event transmitted'));
        }
        // ✅ CONDITIONALLY save to database - SEPARATED BY EVENT TYPE
        let activityId = null;
        if (shouldSave) {
            // Special handling for panic_button - save to emergency_log instead
            if (event_type === 'panic_button') {
                try {
                    const [result] = yield (0, db_1.query)(`INSERT INTO emergency_log (device_id, event_type, status, triggered_by, timestamp) VALUES ($1, $2, $3, $4, $5)`, [device_id, 'panic_button', 'active', 'device', new Date()]);
                    activityId = result.insertId;
                    console.log(formatLog('🚨', 'Panic button saved to emergency_log'));
                }
                catch (error) {
                    console.error(formatLog('⚠️', 'Failed to save panic_button to emergency_log'));
                }
            }
            else {
                // Define sensor event types that should go to sensor_log
                const sensorEventTypes = ['obstacle', 'vibration', 'button_press', 'gsm_status', 'water_detected', 'dark_detected', 'light_detected'];
                const isUserMovement = !sensorEventTypes.includes(event_type);
                if (isUserMovement) {
                    // User movement events (walking, idle, error, running) go to activity_log
                    const [result] = yield (0, db_1.query)(`INSERT INTO activity_log (device_id, event_type, payload, timestamp) VALUES ($1, $2, $3, $4)`, [device_id, event_type, typeof payload === 'string' ? payload : JSON.stringify(payload || {}), new Date()]);
                    activityId = result.insertId;
                    console.log(formatLog('✓', 'User movement activity saved'));
                }
                else {
                    // Sensor events (obstacle, dark_detected, light_detected, etc) go to sensor_log
                    const [result] = yield (0, db_1.query)(`INSERT INTO sensor_log (device_id, sensor_type, sensor_value, timestamp) VALUES ($1, $2, $3, $4)`, [device_id, event_type, JSON.stringify(payload || {}), new Date()]);
                    activityId = result.insertId;
                    console.log(formatLog('✓', 'Sensor event saved'));
                }
            }
            // ✅ UPDATE DEVICE STATUS with sensor data for real-time tracking
            yield updateDeviceStatus(device_id, event_type, parsedPayload);
        }
        res.status(201).json({
            success: true,
            message: shouldSave ? 'Activity logged' : 'Activity received (not logged - debounced)',
            id: activityId,
            device_id,
            serial_number: serial_number || null,
            event_type,
            payload: parsedPayload,
            timestamp: new Date().toISOString()
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Activity creation failed'));
        res.status(500).json({
            success: false,
            message: 'Failed to create activity log',
            error: error instanceof Error ? error.message : String(error)
        });
    }
});
exports.createActivityLog = createActivityLog;
