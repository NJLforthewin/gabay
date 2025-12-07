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
/**
 * Helper function to update device_status table based on sensor events
 * This keeps real-time status synchronized with latest sensor readings
 */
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
         VALUES (?, ${Object.keys(updateFields).map(() => '?').join(', ')})
         ON DUPLICATE KEY UPDATE ${setClause}`, [device_id, ...values, ...values]);
                console.log(`✅ Device status updated for device ${device_id}:`, updateFields);
            }
        }
        catch (error) {
            console.error(`⚠️ Failed to update device status for device ${device_id}:`, error);
            // Don't throw - this shouldn't block activity logging
        }
    });
}
const getActivityLogs = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    console.log('==============================');
    console.log('[ACTIVITY ENDPOINT HIT]', {
        time: new Date().toISOString(),
        method: req.method,
        url: req.originalUrl,
        query: req.query,
        user: req.user || null
    });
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
            queryStr += ' JOIN device d ON al.device_id = d.device_id WHERE d.serial_number = ?';
            params.push(serial_number);
        }
        else if (device_id) {
            queryStr += ' WHERE al.device_id = ?';
            params.push(device_id);
        }
        else {
            // No device specified, return empty
            return res.json({ success: true, data: [] });
        }
        if (eventType) {
            queryStr += ' AND al.event_type = ?';
            params.push(eventType);
        }
        if (startDate && endDate) {
            queryStr += ' AND DATE(al.timestamp) BETWEEN ? AND ?';
            params.push(startDate, endDate);
        }
        queryStr += ' ORDER BY al.timestamp DESC LIMIT 100';
        console.log('[ACTIVITY SQL]', { queryStr, params });
        const [rows] = yield (0, db_1.query)(queryStr, params);
        console.log('[ACTIVITY RESULT]', { rowCount: rows.length });
        res.json({ success: true, data: rows });
    }
    catch (error) {
        console.error('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!');
        console.error('[getActivityLogs ERROR]', {
            error,
            queryParams: req.query,
            time: new Date().toISOString()
        });
        console.error('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!');
        res.status(500).json({
            success: false,
            message: 'Failed to fetch activity logs',
            error: (error && typeof error === 'object' && 'message' in error) ? error.message : String(error)
        });
    }
    console.log('==============================');
});
exports.getActivityLogs = getActivityLogs;
const createActivityLog = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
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
        const [deviceRows] = yield (0, db_1.query)('SELECT serial_number FROM device WHERE device_id = ?', [device_id]);
        const deviceRowsArray = Array.isArray(deviceRows) ? deviceRows : [];
        const serial_number = Array.isArray(deviceRowsArray) && deviceRowsArray.length > 0 ? deviceRowsArray[0].serial_number : null;
        // ✅ SMART FILTER: Debounce duplicate events
        const { shouldSave, reason, lastEventTime } = yield (0, smartFilters_1.shouldSaveActivity)(device_id, event_type);
        console.log('[Activity Smart Filter]', {
            device_id,
            event_type,
            shouldSave,
            reason,
            lastEventTime
        });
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
            console.log(`📡 Activity event emitted for device ${device_id}, type: ${event_type}`);
        }
        // ✅ CONDITIONALLY save to database
        let activityId = null;
        if (shouldSave) {
            const [result] = yield (0, db_1.query)(`INSERT INTO activity_log (device_id, event_type, payload, timestamp) VALUES (?, ?, ?, ?)`, [device_id, event_type, typeof payload === 'string' ? payload : JSON.stringify(payload || {}), new Date()]);
            activityId = result.insertId;
            console.log(`✅ Activity saved: device ${device_id}, event: ${event_type}`);
            // ✅ UPDATE DEVICE STATUS with sensor data for real-time tracking
            yield updateDeviceStatus(device_id, event_type, parsedPayload);
        }
        else {
            console.log(`⏩ Activity skipped (debounced): ${reason}`);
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
        console.error('[createActivityLog ERROR]', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create activity log',
            error: error instanceof Error ? error.message : String(error)
        });
    }
});
exports.createActivityLog = createActivityLog;
