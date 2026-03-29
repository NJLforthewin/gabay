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
exports.getDeviceHealthHistory = exports.receiveDeviceHealth = exports.receiveBatteryStatus = exports.deleteDevice = exports.updateDevice = exports.createDevice = exports.getDeviceById = exports.getAllDevices = exports.getDeviceBySerial = void 0;
const db_1 = require("../utils/db");
// Get device by serial number
const getDeviceBySerial = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { serial_number } = req.params;
        const [rows] = yield (0, db_1.query)('SELECT * FROM device WHERE serial_number = $1', [serial_number]);
        const devices = rows;
        if (devices.length === 0)
            return res.status(404).json({ message: 'Device not found' });
        res.json(devices[0]);
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.getDeviceBySerial = getDeviceBySerial;
// TODO: integrate with IoT device data stream
const getAllDevices = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        let rows;
        if (userId) {
            [rows] = yield (0, db_1.query)('SELECT * FROM device WHERE user_id = $1', [userId]);
        }
        else {
            [rows] = yield (0, db_1.query)('SELECT * FROM device');
        }
        res.json(rows);
    }
    catch (error) {
        console.error('[DEVICE] getAllDevices: Database error', error);
        res.status(500).json({ message: 'Database error', error: error instanceof Error ? error.message : error });
    }
});
exports.getAllDevices = getAllDevices;
const getDeviceById = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _b;
    try {
        const userId = (_b = req.user) === null || _b === void 0 ? void 0 : _b.userId;
        const { id } = req.params;
        let rows;
        if (userId) {
            [rows] = yield (0, db_1.query)('SELECT * FROM device WHERE device_id = $1 AND user_id = $2', [id, userId]);
        }
        else {
            [rows] = yield (0, db_1.query)('SELECT * FROM device WHERE device_id = $1', [id]);
        }
        const devices = rows;
        if (devices.length === 0)
            return res.status(404).json({ message: 'Device not found' });
        res.json(devices[0]);
    }
    catch (error) {
        console.error('[DEVICE] getDeviceById: Database error', error);
        res.status(500).json({ message: 'Database error', error: error instanceof Error ? error.message : error });
    }
});
exports.getDeviceById = getDeviceById;
const createDevice = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _c;
    try {
        const userId = (_c = req.user) === null || _c === void 0 ? void 0 : _c.userId;
        if (!userId)
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const device = Object.assign(Object.assign({}, req.body), { user_id: userId });
        const [result] = yield (0, db_1.query)('INSERT INTO device SET $1', [device]);
        const insertResult = result;
        res.status(201).json(Object.assign({ device_id: insertResult.insertId }, device));
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.createDevice = createDevice;
const updateDevice = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _d;
    try {
        const userId = (_d = req.user) === null || _d === void 0 ? void 0 : _d.userId;
        if (!userId)
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const device = req.body;
        const [result] = yield (0, db_1.query)('UPDATE device SET $1 WHERE device_id = $2 AND user_id = $3', [device, id, userId]);
        const updateResult = result;
        if (updateResult.affectedRows === 0)
            return res.status(404).json({ message: 'Device not found' });
        res.json(Object.assign({ device_id: id }, device));
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.updateDevice = updateDevice;
const deleteDevice = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _e;
    try {
        const userId = (_e = req.user) === null || _e === void 0 ? void 0 : _e.userId;
        if (!userId)
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const [result] = yield (0, db_1.query)('DELETE FROM device WHERE device_id = $1 AND user_id = $2', [id, userId]);
        const deleteResult = result;
        if (deleteResult.affectedRows === 0)
            return res.status(404).json({ message: 'Device not found' });
        res.json({ device_id: id, message: 'Device deleted' });
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.deleteDevice = deleteDevice;
/**
 * POST /api/devices/battery-status
 * Receive battery status from Arduino/ESP32 device
 * Called every 5 minutes by device
 *
 * Expected payload:
 * {
 *   "device_id": 118,
 *   "serial_number": "050",
 *   "battery_level": 75,
 *   "is_charging": false,
 *   "timestamp": "2025-12-14T10:30:45Z"
 * }
 */
const receiveBatteryStatus = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { device_id, serial_number, battery_level, is_charging, timestamp } = req.body;
        // Validate required fields
        if (!device_id || !serial_number || battery_level === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: device_id, serial_number, battery_level'
            });
        }
        // Verify device exists and matches serial number
        const [deviceRows] = yield (0, db_1.query)('SELECT device_id FROM device WHERE device_id = $1 AND serial_number = $2', [device_id, serial_number]);
        if (deviceRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Device not found or serial number mismatch'
            });
        }
        // Update device table with current battery status
        yield (0, db_1.query)(`UPDATE device 
             SET battery_level = $1, is_charging = $2, battery_last_update = NOW()
             WHERE device_id = $3`, [battery_level, is_charging ? 1 : 0, device_id]);
        // Insert into device_health table for historical tracking
        yield (0, db_1.query)(`INSERT INTO device_health (device_id, battery_level, battery_is_charging, timestamp)
             VALUES ($1, $2, $3, $4)`, [device_id, battery_level, is_charging ? 1 : 0, timestamp || new Date().toISOString()]);
        console.log(`[BATTERY] Device ${device_id}: ${battery_level}% ${is_charging ? '(charging)' : '(discharging)'}`);
        return res.status(200).json({
            success: true,
            message: 'Battery status received and stored',
            device_id,
            battery_level,
            timestamp: new Date().toISOString()
        });
    }
    catch (error) {
        console.error('[BATTERY] Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Database error',
            error: error instanceof Error ? error.message : String(error)
        });
    }
});
exports.receiveBatteryStatus = receiveBatteryStatus;
/**
 * POST /api/devices/health
 * Receive device health/heartbeat data from Arduino/ESP32
 * Called every 30 seconds by device
 *
 * Expected payload:
 * {
 *   "device_id": 118,
 *   "serial_number": "050",
 *   "wifi_rssi": -55,
 *   "gps_satellites": 8,
 *   "free_ram": 125000,
 *   "uptime_seconds": 3600,
 *   "timestamp": "2025-12-14T10:30:45Z"
 * }
 */
const receiveDeviceHealth = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { device_id, serial_number, wifi_rssi, gps_satellites, free_ram, uptime_seconds, timestamp } = req.body;
        // Validate required fields
        if (!device_id || !serial_number) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: device_id, serial_number'
            });
        }
        // Verify device exists
        const [deviceRows] = yield (0, db_1.query)('SELECT device_id FROM device WHERE device_id = $1 AND serial_number = $2', [device_id, serial_number]);
        if (deviceRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Device not found or serial number mismatch'
            });
        }
        // Update device table with current health metrics
        yield (0, db_1.query)(`UPDATE device 
             SET wifi_rssi = $1, gps_satellites = $2, device_uptime = $3, health_last_update = NOW()
             WHERE device_id = $4`, [wifi_rssi || null, gps_satellites || null, uptime_seconds || null, device_id]);
        // Insert into device_health table for historical tracking
        yield (0, db_1.query)(`INSERT INTO device_health (device_id, wifi_rssi, gps_satellites, device_uptime, free_ram, timestamp)
             VALUES ($1, $2, $3, $4, $5, $6)`, [device_id, wifi_rssi || null, gps_satellites || null, uptime_seconds || null, free_ram || null, timestamp || new Date().toISOString()]);
        console.log(`[HEALTH] Device ${device_id}: WiFi ${wifi_rssi}dBm | GPS ${gps_satellites} sats | Free RAM ${free_ram} bytes`);
        return res.status(200).json({
            success: true,
            message: 'Health status received and stored',
            device_id,
            metrics: { wifi_rssi, gps_satellites, uptime_seconds },
            timestamp: new Date().toISOString()
        });
    }
    catch (error) {
        console.error('[HEALTH] Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Database error',
            error: error instanceof Error ? error.message : String(error)
        });
    }
});
exports.receiveDeviceHealth = receiveDeviceHealth;
/**
 * GET /api/devices/:deviceId/health-history
 * Get health history for device (for admin dashboard graphs)
 * Protected endpoint - requires authentication
 *
 * Query params:
 * - hours: number of hours to retrieve (default 24)
 */
const getDeviceHealthHistory = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { deviceId } = req.params;
        const hours = parseInt(req.query.hours) || 24;
        // Verify device exists
        const [deviceRows] = yield (0, db_1.query)('SELECT device_id, serial_number FROM device WHERE device_id = $1', [deviceId]);
        if (deviceRows.length === 0) {
            return res.status(404).json({ message: 'Device not found' });
        }
        // Get health history
        const [history] = yield (0, db_1.query)(`SELECT id, device_id, battery_level, wifi_rssi, gps_satellites, 
                    device_uptime, free_ram, timestamp
             FROM device_health 
             WHERE device_id = $1 AND timestamp > DATE_SUB(NOW(), INTERVAL $2 HOUR)
             ORDER BY timestamp DESC`, [deviceId, hours]);
        // Get current device status
        const [currentStatus] = yield (0, db_1.query)(`SELECT battery_level, battery_last_update, is_charging, wifi_rssi, 
                    gps_satellites, device_uptime, health_last_update
             FROM device WHERE device_id = $1`, [deviceId]);
        const current = currentStatus[0] || {};
        return res.status(200).json({
            success: true,
            device_id: deviceId,
            hours,
            current_status: {
                battery_level: current.battery_level,
                is_charging: current.is_charging,
                battery_last_update: current.battery_last_update,
                wifi_rssi: current.wifi_rssi,
                gps_satellites: current.gps_satellites,
                device_uptime: current.device_uptime,
                health_last_update: current.health_last_update
            },
            history: history,
            record_count: history.length
        });
    }
    catch (error) {
        console.error('[HEALTH-HISTORY] Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Database error',
            error: error instanceof Error ? error.message : String(error)
        });
    }
});
exports.getDeviceHealthHistory = getDeviceHealthHistory;
