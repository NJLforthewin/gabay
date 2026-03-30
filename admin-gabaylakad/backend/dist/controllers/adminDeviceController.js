"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDeviceLocation = exports.getDeviceGsmStatus = exports.getDeviceNightReflectorStatus = exports.getDeviceSensorStatus = exports.getDashboardDeviceStats = exports.acknowledgeAlert = exports.getDeviceAlerts = exports.getDeviceHealthHistory = exports.getDeviceHealth = exports.getDeviceStats = exports.deactivateDevice = exports.activateDevice = exports.getDeviceStatus = exports.listDevices = void 0;
const logger_1 = __importDefault(require("../utils/logger"));
const db_1 = require("../utils/db");
const formatLog = (emoji, message) => {
    return `${emoji} [server]: ${message}`;
};
/**
 * GET /api/admin/devices
 * List all devices with activation status
 */
const listDevices = async (req, res) => {
    try {
        const result = await (0, db_1.query)('SELECT * FROM device ORDER BY created_at DESC');
        logger_1.default.info(formatLog('📋', `Listed ${result.rows.length} devices`));
        return res.status(200).json({
            message: 'Devices retrieved successfully',
            count: result.rows.length,
            devices: result.rows
        });
    }
    catch (error) {
        logger_1.default.error(formatLog('❌', 'Failed to list devices'));
        return res.status(500).json({
            message: 'Failed to retrieve devices',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.listDevices = listDevices;
/**
 * GET /api/admin/devices/:deviceId
 * Get detailed status of a specific device
 */
const getDeviceStatus = async (req, res) => {
    const { deviceId } = req.params;
    if (!deviceId)
        return res.status(400).json({ message: 'Device ID is required' });
    try {
        const result = await (0, db_1.query)('SELECT * FROM device WHERE device_id = $1', [deviceId]);
        if (!result.rows.length)
            return res.status(404).json({ message: 'Device not found' });
        return res.status(200).json({
            message: 'Device status retrieved successfully',
            device: result.rows[0]
        });
    }
    catch (error) {
        logger_1.default.error(formatLog('❌', 'Failed to get device status'));
        return res.status(500).json({
            message: 'Failed to retrieve device status',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceStatus = getDeviceStatus;
/**
 * POST /api/admin/devices/:deviceId/activate
 * Safely activate a device
 */
const activateDevice = async (req, res) => {
    const { deviceId } = req.params;
    const adminUserId = Number(req.user?.userId);
    if (!deviceId || !adminUserId)
        return res.status(400).json({ message: 'Device ID and admin user required' });
    try {
        await (0, db_1.transaction)(async (client) => {
            await client.query('UPDATE device SET is_active = true, updated_at = NOW() WHERE device_id = $1', [deviceId]);
        }, 'Failed to activate device');
        logger_1.default.info(formatLog('✓', `Device ${deviceId} activated by admin ${adminUserId}`));
        return res.status(200).json({
            message: 'Device activated successfully',
            device_id: deviceId,
            is_active: true
        });
    }
    catch (error) {
        logger_1.default.error(formatLog('❌', 'Failed to activate device'));
        return res.status(500).json({
            message: 'Failed to activate device',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.activateDevice = activateDevice;
/**
 * POST /api/admin/devices/:deviceId/deactivate
 * Safely deactivate a device
 */
const deactivateDevice = async (req, res) => {
    const { deviceId } = req.params;
    const adminUserId = Number(req.user?.userId);
    if (!deviceId || !adminUserId)
        return res.status(400).json({ message: 'Device ID and admin user required' });
    try {
        await (0, db_1.transaction)(async (client) => {
            await client.query('UPDATE device SET is_active = false, updated_at = NOW() WHERE device_id = $1', [deviceId]);
        }, 'Failed to deactivate device');
        logger_1.default.info(formatLog('✓', `Device ${deviceId} deactivated by admin ${adminUserId}`));
        return res.status(200).json({
            message: 'Device deactivated successfully',
            device_id: deviceId,
            is_active: false
        });
    }
    catch (error) {
        logger_1.default.error(formatLog('❌', 'Failed to deactivate device'));
        return res.status(500).json({
            message: 'Failed to deactivate device',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.deactivateDevice = deactivateDevice;
/**
 * GET /api/admin/devices/stats/count
 * Get device statistics
 */
const getDeviceStats = async (req, res) => {
    try {
        const result = await (0, db_1.query)('SELECT COUNT(*) as total_count, SUM(CASE WHEN is_active = true THEN 1 ELSE 0 END) as active_count FROM device');
        return res.status(200).json({
            message: 'Device statistics retrieved successfully',
            stats: result.rows[0]
        });
    }
    catch (error) {
        return res.status(500).json({
            message: 'Failed to retrieve device statistics',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceStats = getDeviceStats;
/**
 * GET /api/admin/devices/:deviceId/health
 * Get current device health status
 */
const getDeviceHealth = async (req, res) => {
    const { deviceId } = req.params;
    if (!deviceId)
        return res.status(400).json({ message: 'Device ID is required' });
    try {
        const result = await (0, db_1.query)(`
            SELECT 
                d.device_id, 
                d.serial_number, 
                d.is_active,
                b.battery_level,
                b.timestamp as last_battery_update
            FROM device d
            LEFT JOIN battery_status b ON d.device_id = b.device_id
            WHERE d.device_id = $1
            ORDER BY b.timestamp DESC
            LIMIT 1
        `, [deviceId]);
        if (!result.rows.length)
            return res.status(404).json({ message: 'Device not found' });
        const deviceData = result.rows[0];
        return res.status(200).json({
            message: 'Device health retrieved successfully',
            device: {
                device_id: deviceData.device_id,
                serial_number: deviceData.serial_number,
                status: deviceData.is_active ? 'ONLINE' : 'OFFLINE',
                battery_level: deviceData.battery_level || 0,
                last_updated: deviceData.last_battery_update || null
            }
        });
    }
    catch (error) {
        return res.status(500).json({
            message: 'Failed to retrieve device health',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceHealth = getDeviceHealth;
/**
 * GET /api/admin/devices/:deviceId/health-history
 * Get historical health data
 */
const getDeviceHealthHistory = async (req, res) => {
    const { deviceId } = req.params;
    if (!deviceId)
        return res.status(400).json({ message: 'Device ID is required' });
    try {
        const result = await (0, db_1.query)('SELECT * FROM device_health WHERE device_id = $1 ORDER BY timestamp DESC LIMIT 100', [deviceId]);
        return res.status(200).json({
            message: 'Device health history retrieved successfully',
            device_id: deviceId,
            history: result.rows
        });
    }
    catch (error) {
        return res.status(500).json({
            message: 'Failed to retrieve device health history',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceHealthHistory = getDeviceHealthHistory;
/**
 * GET /api/admin/devices/:deviceId/alerts
 * Get device alerts
 */
const getDeviceAlerts = async (req, res) => {
    const { deviceId } = req.params;
    if (!deviceId)
        return res.status(400).json({ message: 'Device ID is required' });
    try {
        const result = await (0, db_1.query)('SELECT * FROM device_alerts WHERE device_id = $1 ORDER BY created_at DESC', [deviceId]);
        return res.status(200).json({
            message: 'Device alerts retrieved successfully',
            device_id: deviceId,
            alerts: result.rows
        });
    }
    catch (error) {
        return res.status(500).json({
            message: 'Failed to retrieve device alerts',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceAlerts = getDeviceAlerts;
/**
 * POST /api/admin/alerts/:alertId/acknowledge
 * Acknowledge an alert
 */
const acknowledgeAlert = async (req, res) => {
    const { alertId } = req.params;
    const adminUserId = req.user?.userId;
    if (!alertId || !adminUserId)
        return res.status(400).json({ message: 'Alert ID and admin user required' });
    try {
        await (0, db_1.query)('UPDATE device_alerts SET is_acknowledged = true, acknowledged_by = $1, acknowledged_at = NOW() WHERE alert_id = $2', [adminUserId, alertId]);
        return res.status(200).json({ message: 'Alert acknowledged successfully', alert_id: alertId });
    }
    catch (error) {
        return res.status(500).json({
            message: 'Failed to acknowledge alert',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.acknowledgeAlert = acknowledgeAlert;
/**
 * GET /api/admin/dashboard/device-stats
 * Get dashboard statistics
 */
const getDashboardDeviceStats = async (req, res) => {
    try {
        const result = await (0, db_1.query)('SELECT SUM(CASE WHEN is_active = true THEN 1 ELSE 0 END) as active_count, COUNT(*) as total_count FROM device');
        return res.status(200).json({
            message: 'Dashboard statistics retrieved successfully',
            stats: result.rows[0]
        });
    }
    catch (error) {
        return res.status(500).json({
            message: 'Failed to retrieve dashboard statistics',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDashboardDeviceStats = getDashboardDeviceStats;
/**
 * GET /api/admin/devices/:deviceId/sensor-status
 * Get sensor readings
 */
const getDeviceSensorStatus = async (req, res) => {
    const { deviceId } = req.params;
    try {
        const result = await (0, db_1.query)('SELECT * FROM sensor_log WHERE device_id = $1 ORDER BY timestamp DESC LIMIT 20', [deviceId]);
        return res.status(200).json({
            message: 'Sensor status retrieved successfully',
            device_id: deviceId,
            sensors: result.rows
        });
    }
    catch (error) {
        return res.status(500).json({
            message: 'Failed to retrieve sensor status',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceSensorStatus = getDeviceSensorStatus;
/**
 * GET /api/admin/devices/:deviceId/night-reflector-status
 * Get night reflector status
 */
const getDeviceNightReflectorStatus = async (req, res) => {
    const { deviceId } = req.params;
    try {
        const result = await (0, db_1.query)('SELECT * FROM night_reflector_status WHERE device_id = $1 ORDER BY timestamp DESC LIMIT 1', [deviceId]);
        if (!result.rows.length) {
            return res.status(200).json({
                message: 'No night reflector data available',
                device_id: deviceId,
                status: null
            });
        }
        return res.status(200).json({
            message: 'Night reflector status retrieved',
            device_id: deviceId,
            status: result.rows[0]
        });
    }
    catch (error) {
        return res.status(500).json({
            message: 'Failed to retrieve night reflector status',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceNightReflectorStatus = getDeviceNightReflectorStatus;
/**
 * GET /api/admin/devices/:deviceId/gsm-status
 * Get GSM network status
 */
const getDeviceGsmStatus = async (req, res) => {
    const { deviceId } = req.params;
    try {
        const result = await (0, db_1.query)("SELECT * FROM sensor_log WHERE device_id = $1 AND sensor_type = 'gsm_status' ORDER BY timestamp DESC LIMIT 1", [deviceId]);
        if (!result.rows.length) {
            return res.status(200).json({
                message: 'No GSM data available',
                device_id: deviceId,
                status: null
            });
        }
        return res.status(200).json({
            message: 'GSM status retrieved',
            device_id: deviceId,
            status: result.rows[0]
        });
    }
    catch (error) {
        return res.status(500).json({
            message: 'Failed to retrieve GSM status',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceGsmStatus = getDeviceGsmStatus;
/**
 * GET /api/admin/devices/:deviceId/location
 * Get device location
 */
const getDeviceLocation = async (req, res) => {
    const { deviceId } = req.params;
    try {
        const result = await (0, db_1.query)('SELECT * FROM location_log WHERE device_id = $1 ORDER BY timestamp DESC LIMIT 1', [deviceId]);
        if (!result.rows.length) {
            return res.status(200).json({
                message: 'No location data available',
                device_id: deviceId,
                location: null
            });
        }
        return res.status(200).json({
            message: 'Location retrieved',
            device_id: deviceId,
            location: result.rows[0]
        });
    }
    catch (error) {
        return res.status(500).json({
            message: 'Failed to retrieve location',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceLocation = getDeviceLocation;
