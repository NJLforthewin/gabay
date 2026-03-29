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
exports.getWaterDetectorStats = exports.createWaterDetectionEvent = exports.getWaterDetectorHistory = exports.getWaterDetectorStatus = void 0;
const db_1 = require("../utils/db");
const smartFilters_1 = require("../utils/smartFilters");
/**
 * Get latest water detector status for user's device
 * Retrieves the most recent water detection reading
 */
const getWaterDetectorStatus = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        // Get user's device_id
        const userResult = yield (0, db_1.query)('SELECT device_id FROM \"user\" WHERE user_id = $1', [userId]);
        if (!userResult[0] || userResult[0].length === 0) {
            return res.status(401).json({ success: false, message: 'User device not found' });
        }
        const deviceId = userResult[0][0].device_id;
        // Get latest water detector status
        const result = yield (0, db_1.query)(`SELECT 
        wd.water_id,
        wd.device_id,
        wd.detected,
        wd.sensor_value,
        wd.sensitivity_level,
        wd.timestamp,
        d.serial_number
      FROM water_detector_status wd
      JOIN device d ON wd.device_id = d.device_id
      WHERE wd.device_id = $1
      ORDER BY wd.timestamp DESC
      LIMIT 1`, [deviceId]);
        const data = result[0];
        if (data.length === 0) {
            return res.json({
                success: true,
                data: {
                    device_id: deviceId,
                    detected: 0,
                    sensor_value: null,
                    timestamp: null,
                    message: 'No water detection data yet'
                }
            });
        }
        res.json({ success: true, data: data[0] });
    }
    catch (error) {
        console.error('[getWaterDetectorStatus ERROR]', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch water detector status',
            error: error instanceof Error ? error.message : String(error)
        });
    }
});
exports.getWaterDetectorStatus = getWaterDetectorStatus;
/**
 * Get water detector history for a date range
 * Used for generating reports and analyzing water detection patterns
 */
const getWaterDetectorHistory = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _b;
    try {
        const userId = (_b = req.user) === null || _b === void 0 ? void 0 : _b.userId;
        const { startDate, endDate, limit = 100 } = req.query;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        // Get user's device_id
        const userResult = yield (0, db_1.query)('SELECT device_id FROM \"user\" WHERE user_id = $1', [userId]);
        if (!userResult[0] || userResult[0].length === 0) {
            return res.status(404).json({ success: false, message: 'User device not found' });
        }
        const deviceId = userResult[0][0].device_id;
        let queryStr = `
      SELECT 
        wd.water_id,
        wd.device_id,
        wd.detected,
        wd.sensor_value,
        wd.sensitivity_level,
        wd.timestamp,
        d.serial_number
      FROM water_detector_status wd
      JOIN device d ON wd.device_id = d.device_id
      WHERE wd.device_id = $1
    `;
        const params = [deviceId];
        if (startDate && endDate) {
            queryStr += ' AND wd.timestamp BETWEEN $2 AND $3';
            params.push(startDate, endDate);
        }
        queryStr += ' ORDER BY wd.timestamp DESC LIMIT $' + (params.length + 1);
        params.push(parseInt(limit) || 100);
        const result = yield (0, db_1.query)(queryStr, params);
        res.json({
            success: true,
            count: result[0] ? result[0].length : 0,
            data: result[0]
        });
    }
    catch (error) {
        console.error('[getWaterDetectorHistory ERROR]', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch water detector history',
            error: error instanceof Error ? error.message : String(error)
        });
    }
});
exports.getWaterDetectorHistory = getWaterDetectorHistory;
/**
 * Create/update water detection event
 * Called by Arduino device when water is detected
 *
 * Expected payload:
 * {
 *   "device_id": 63,
 *   "detected": 1,
 *   "sensor_value": 1023,
 *   "sensitivity_level": 500
 * }
 */
const createWaterDetectionEvent = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { device_id, detected, sensor_value, sensitivity_level } = req.body;
        // Validate required fields
        if (!device_id || detected === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: device_id, detected'
            });
        }
        // Verify device exists
        const deviceResult = yield (0, db_1.query)('SELECT serial_number FROM device WHERE device_id = $1', [device_id]);
        if (!deviceResult[0] || deviceResult[0].length === 0) {
            return res.status(404).json({ success: false, message: 'Device not found' });
        }
        const serial_number = deviceResult[0][0].serial_number;
        const statusInt = detected ? 1 : 0;
        // ✅ SMART FILTER: Check if status changed
        const { shouldSave, reason, lastStatus } = yield (0, smartFilters_1.shouldSaveWaterStatus)(device_id, statusInt);
        console.log('[Water Smart Filter]', {
            device_id,
            currentStatus: statusInt === 1 ? 'Wet' : 'Dry',
            lastStatus: lastStatus === null ? 'Unknown' : (lastStatus === 1 ? 'Wet' : 'Dry'),
            shouldSave,
            reason
        });
        // ✅ ALWAYS emit socket event (real-time dashboard needs current status)
        const io = req.app.get('io');
        if (io) {
            io.emit('water_detection', {
                water_id: undefined,
                device_id,
                serial_number,
                detected: statusInt,
                sensor_value: sensor_value || null,
                sensitivity_level: sensitivity_level || 500,
                timestamp: new Date().toISOString()
            });
            console.log(`💧 Water detection event emitted for device ${device_id}: detected=${statusInt}`);
        }
        // ✅ CONDITIONALLY save to database
        let water_id = null;
        if (shouldSave) {
            const result = yield (0, db_1.query)(`INSERT INTO water_detector_status 
         (device_id, detected, sensor_value, sensitivity_level, timestamp) 
         VALUES ($1, $2, $3, $4, NOW()) RETURNING water_id`, [device_id, statusInt, sensor_value || null, sensitivity_level || 500]);
            const resultRows = result[0];
            water_id = resultRows && resultRows.length > 0 ? resultRows[0].water_id : null;
            console.log(`✅ Water saved: device ${device_id} = ${statusInt === 1 ? 'WET' : 'DRY'}`);
            // Update device_status for real-time display
            yield (0, db_1.query)(`UPDATE device_status 
         SET water_detected = $1, water_sensor_value = $2, updated_at = NOW()
         WHERE device_id = $3`, [statusInt, sensor_value || null, device_id]).catch(() => {
                // Silent fail for device_status update
            });
            // If water detected, create alert
            if (statusInt === 1) {
                try {
                    const userResult = yield (0, db_1.query)('SELECT user_id FROM \"user\" WHERE device_id = $1', [device_id]);
                    if (userResult[0] && userResult[0].length > 0) {
                        const user_id = userResult[0][0].user_id;
                        yield (0, db_1.query)(`INSERT INTO alert (device_id, user_id, serial_number, alert_type, alert_description, trigger_type, timestamp)
               VALUES ($1, $2, $3, $4, $5, $6, NOW())`, [device_id, user_id, serial_number, 'Water Detection', 'Water detected near device', 'water_detector']);
                        console.log(`⚠️ Water detection alert created for device ${device_id}`);
                    }
                }
                catch (alertError) {
                    console.error('[Water Detection Alert Error]', alertError);
                }
            }
        }
        else {
            console.log(`⏩ Water skipped: ${reason}`);
        }
        res.status(201).json({
            success: true,
            message: shouldSave ? 'Water detection event recorded' : 'Water status received (not logged)',
            data: {
                water_id,
                device_id,
                serial_number,
                detected: statusInt,
                sensor_value: sensor_value || null,
                sensitivity_level: sensitivity_level || 500,
                timestamp: new Date().toISOString()
            }
        });
    }
    catch (error) {
        console.error('[createWaterDetectionEvent ERROR]', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create water detection event',
            error: error instanceof Error ? error.message : String(error)
        });
    }
});
exports.createWaterDetectionEvent = createWaterDetectionEvent;
/**
 * Get water detection statistics for dashboard
 * Returns count of detections and last detection time
 */
const getWaterDetectorStats = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _c;
    try {
        const userId = (_c = req.user) === null || _c === void 0 ? void 0 : _c.userId;
        const { days = 7 } = req.query;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        // Get user's device_id
        const userResult = yield (0, db_1.query)('SELECT device_id FROM \"user\" WHERE user_id = $1', [userId]);
        if (!userResult[0] || userResult[0].length === 0) {
            return res.status(404).json({ success: false, message: 'User device not found' });
        }
        const deviceId = userResult[0][0].device_id;
        // Get detection count and statistics
        const result = yield (0, db_1.query)(`SELECT 
        COUNT(*) as total_detections,
        SUM(CASE WHEN detected = 1 THEN 1 ELSE 0 END) as water_detected_count,
        AVG(sensor_value) as avg_sensor_value,
        MAX(sensor_value) as max_sensor_value,
        MIN(sensor_value) as min_sensor_value,
        MAX(timestamp) as last_detection_time
      FROM water_detector_status
      WHERE device_id = $1 AND timestamp >= NOW() - INTERVAL '1 day' * $2`, [deviceId, days]);
        const stats = result[0] && result[0].length > 0 ? result[0][0] : {};
        res.json({
            success: true,
            data: stats[0] || {
                total_detections: 0,
                water_detected_count: 0,
                avg_sensor_value: null,
                max_sensor_value: null,
                min_sensor_value: null,
                last_detection_time: null
            }
        });
    }
    catch (error) {
        console.error('[getWaterDetectorStats ERROR]', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch water detector statistics',
            error: error instanceof Error ? error.message : String(error)
        });
    }
});
exports.getWaterDetectorStats = getWaterDetectorStats;
