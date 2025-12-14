"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDeviceLocation = exports.getDeviceGsmStatus = exports.getDeviceNightReflectorStatus = exports.getDeviceSensorStatus = exports.getDashboardDeviceStats = exports.acknowledgeAlert = exports.getDeviceAlerts = exports.getDeviceHealthHistory = exports.getDeviceHealth = exports.getDeviceStats = exports.deactivateDevice = exports.activateDevice = exports.getDeviceStatus = exports.listDevices = void 0;
const db_1 = require("../utils/db");
const adminValidators_1 = require("../utils/adminValidators");
const adminAuditLogger_1 = require("../utils/adminAuditLogger");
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
/**
 * GET /api/admin/devices
 * List all devices with activation status
 */
const listDevices = async (req, res) => {
    try {
        const [devices] = await (0, db_1.query)(`
            SELECT 
                d.device_id,
                d.serial_number,
                d.is_active,
                d.created_at,
                d.updated_at,
                d.activated_at,
                d.activated_by,
                u_activated.email as activated_by_email,
                u_user.user_id as user_id,
                u_user.email as user_email,
                CONCAT(u_user.first_name, ' ', u_user.last_name) as user_name,
                u_user.is_verified
            FROM device d
            LEFT JOIN user u_activated ON d.activated_by = u_activated.user_id
            LEFT JOIN user u_user ON d.device_id = u_user.device_id AND u_user.is_verified = 1
            ORDER BY d.created_at DESC
        `);
        console.log(formatLog('📋', `Listed ${devices?.length || 0} devices`));
        return res.status(200).json({
            message: 'Devices retrieved successfully',
            count: devices?.length || 0,
            devices: devices || []
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to list devices'));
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
    if (!deviceId) {
        return res.status(400).json({ message: 'Device ID is required' });
    }
    try {
        const [devices] = await (0, db_1.query)(`
            SELECT 
                d.device_id,
                d.serial_number,
                d.is_active,
                d.created_at,
                d.updated_at,
                d.activated_at,
                d.activated_by,
                u_activated.email as activated_by_email,
                u_user.user_id as user_id,
                u_user.email as user_email,
                CONCAT(u_user.first_name, ' ', u_user.last_name) as user_name,
                u_user.is_verified
            FROM device d
            LEFT JOIN user u_activated ON d.activated_by = u_activated.user_id
            LEFT JOIN user u_user ON d.device_id = u_user.device_id
            WHERE d.device_id = ?
        `, [deviceId]);
        if (!devices || devices.length === 0) {
            return res.status(404).json({ message: 'Device not found' });
        }
        const device = devices[0];
        // Get latest activity
        const [activity] = await (0, db_1.query)(`
            SELECT timestamp, event_type FROM activity_log 
            WHERE device_id = ? 
            ORDER BY timestamp DESC 
            LIMIT 1
        `, [deviceId]);
        // Get battery status
        const [battery] = await (0, db_1.query)(`
            SELECT battery_level, timestamp FROM battery_status 
            WHERE device_id = ? 
            ORDER BY timestamp DESC 
            LIMIT 1
        `, [deviceId]);
        console.log(formatLog('✓', `Device status retrieved for device ${deviceId}`));
        return res.status(200).json({
            message: 'Device status retrieved successfully',
            device: {
                ...device,
                lastActivity: activity?.[0] || null,
                batteryStatus: battery?.[0] || null
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to get device status'));
        return res.status(500).json({
            message: 'Failed to retrieve device status',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceStatus = getDeviceStatus;
/**
 * POST /api/admin/devices/:deviceId/activate
 * Safely activate a device with validation
 */
const activateDevice = async (req, res) => {
    const { deviceId } = req.params;
    const adminUserId = Number(req.user?.userId);
    if (!deviceId || !adminUserId) {
        return res.status(400).json({ message: 'Device ID and admin user required' });
    }
    try {
        // Validate device activation preconditions
        const validation = await (0, adminValidators_1.validateDeviceActivation)(deviceId);
        if (!validation.valid) {
            console.log(formatLog('⚠️', `Activation blocked: ${validation.error}`));
            await (0, adminAuditLogger_1.logAdminActionFailure)(adminUserId, 'DEVICE_ACTIVATE', 'device', Number(deviceId), validation.error || 'Unknown error', { deviceId });
            return res.status(400).json({
                message: validation.error,
                warnings: validation.warnings
            });
        }
        // Use transaction for safe activation
        const result = await (0, db_1.transaction)(async (conn) => {
            const [devices] = await conn.query('SELECT * FROM device WHERE device_id = ?', [deviceId]);
            const device = devices[0];
            // Activate device
            await conn.query('UPDATE device SET is_active = 1, activated_by = ?, activated_at = NOW() WHERE device_id = ?', [adminUserId, deviceId]);
            // Ensure device_power_control entry exists
            const [powerEntries] = await conn.query('SELECT * FROM device_power_control WHERE device_id = ?', [deviceId]);
            if (powerEntries.length === 0) {
                await conn.query('INSERT INTO device_power_control (device_id, is_online, power_status) VALUES (?, ?, ?)', [deviceId, 0, 'offline']);
            }
            return { device };
        }, 'Failed to activate device');
        // Log the successful activation
        await (0, adminAuditLogger_1.logDeviceActivation)(adminUserId, Number(deviceId), result.device);
        console.log(formatLog('✓', `Device ${deviceId} activated by admin ${adminUserId}`));
        return res.status(200).json({
            message: 'Device activated successfully',
            device: {
                device_id: deviceId,
                serial_number: result.device.serial_number,
                is_active: true,
                activated_at: new Date().toISOString(),
                activated_by: adminUserId
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to activate device'));
        const adminUserId = Number(req.user?.userId || 0);
        await (0, adminAuditLogger_1.logAdminActionFailure)(adminUserId, 'DEVICE_ACTIVATE', 'device', Number(deviceId), error instanceof Error ? error.message : String(error));
        return res.status(500).json({
            message: 'Failed to activate device',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.activateDevice = activateDevice;
/**
 * POST /api/admin/devices/:deviceId/deactivate
 * Safely deactivate a device with validation
 */
const deactivateDevice = async (req, res) => {
    const { deviceId } = req.params;
    const adminUserId = Number(req.user?.userId);
    const { reason } = req.body;
    if (!deviceId || !adminUserId) {
        return res.status(400).json({ message: 'Device ID and admin user required' });
    }
    try {
        // Validate device deactivation preconditions
        const validation = await (0, adminValidators_1.validateDeviceDeactivation)(deviceId);
        if (!validation.valid) {
            console.log(formatLog('⚠️', `Deactivation blocked: ${validation.error}`));
            await (0, adminAuditLogger_1.logAdminActionFailure)(adminUserId, 'DEVICE_DEACTIVATE', 'device', Number(deviceId), validation.error || 'Unknown error', { deviceId, reason });
            return res.status(400).json({
                message: validation.error,
                warnings: validation.warnings
            });
        }
        // Use transaction for safe deactivation
        const result = await (0, db_1.transaction)(async (conn) => {
            const [devices] = await conn.query('SELECT * FROM device WHERE device_id = ?', [deviceId]);
            const device = devices[0];
            // Deactivate device
            await conn.query('UPDATE device SET is_active = 0, deactivated_by = ?, deactivated_at = NOW(), deactivation_reason = ? WHERE device_id = ?', [adminUserId, reason || null, deviceId]);
            return { device };
        }, 'Failed to deactivate device');
        // Log the successful deactivation
        await (0, adminAuditLogger_1.logDeviceDeactivation)(adminUserId, Number(deviceId), result.device, reason);
        console.log(formatLog('✓', `Device ${deviceId} deactivated by admin ${adminUserId}`));
        return res.status(200).json({
            message: 'Device deactivated successfully',
            device: {
                device_id: deviceId,
                serial_number: result.device.serial_number,
                is_active: false,
                reason: reason || 'No reason provided'
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to deactivate device'));
        const adminUserId = Number(req.user?.userId || 0);
        await (0, adminAuditLogger_1.logAdminActionFailure)(adminUserId, 'DEVICE_DEACTIVATE', 'device', Number(deviceId), error instanceof Error ? error.message : String(error));
        return res.status(500).json({
            message: 'Failed to deactivate device',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.deactivateDevice = deactivateDevice;
/**
 * GET /api/admin/devices/active/count
 * Get count of active and inactive devices
 */
const getDeviceStats = async (req, res) => {
    try {
        const [stats] = await (0, db_1.query)(`
            SELECT 
                SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_count,
                SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as inactive_count,
                COUNT(*) as total_count,
                SUM(CASE WHEN device_id IN (SELECT device_id FROM user WHERE is_verified = 1) THEN 1 ELSE 0 END) as in_use_count
            FROM device
        `);
        console.log(formatLog('📊', 'Device statistics retrieved'));
        return res.status(200).json({
            message: 'Device statistics retrieved successfully',
            stats: stats?.[0] || {
                active_count: 0,
                inactive_count: 0,
                total_count: 0,
                in_use_count: 0
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to get device statistics'));
        return res.status(500).json({
            message: 'Failed to retrieve device statistics',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceStats = getDeviceStats;
/**
 * GET /api/admin/devices/:deviceId/health
 * Get current device health status with user contact info
 * PRIVACY: Only shows battery, WiFi, GPS metrics + contact info
 * HIDES: Location, device uptime, activity logs
 */
const getDeviceHealth = async (req, res) => {
    const { deviceId } = req.params;
    if (!deviceId) {
        return res.status(400).json({ message: 'Device ID is required' });
    }
    try {
        // Get device hardware status + caregiver info + blind person info
        const [deviceData] = await (0, db_1.query)(`
            SELECT 
                d.device_id,
                d.serial_number,
                d.battery_level,
                d.battery_last_update,
                d.is_charging,
                d.wifi_rssi,
                d.gps_satellites,
                d.health_last_update,
                d.firmware_version,
                u.user_id,
                CONCAT(u.first_name, ' ', u.last_name) as caregiver_name,
                u.email as caregiver_email,
                u.phone_number as caregiver_phone,
                u.relationship as caregiver_relationship,
                u.blind_full_name,
                u.blind_age,
                u.blind_phone_number
            FROM device d
            LEFT JOIN user u ON d.device_id = u.device_id
            WHERE d.device_id = ?
        `, [deviceId]);
        if (!deviceData || deviceData.length === 0) {
            return res.status(404).json({ message: 'Device not found' });
        }
        const device = deviceData[0];
        // Get emergency contact if available
        const [contactData] = await (0, db_1.query)(`
            SELECT c.contact_id, c.name as emergency_contact_name, c.phone_number as emergency_contact_phone
            FROM user_contact uc
            LEFT JOIN contact c ON uc.contact_id = c.contact_id
            WHERE uc.user_id = ? AND uc.relationship = 'emergency'
            LIMIT 1
        `, [device.user_id]);
        // Calculate device health status
        let healthStatus = 'green';
        let alerts = [];
        if (device.battery_level !== null && device.battery_level < 10) {
            healthStatus = 'red';
            alerts.push(`Battery critical: ${device.battery_level}%`);
        }
        else if (device.battery_level !== null && device.battery_level < 30) {
            healthStatus = 'yellow';
            alerts.push(`Battery low: ${device.battery_level}%`);
        }
        if (device.wifi_rssi && device.wifi_rssi < -70) {
            if (healthStatus !== 'red')
                healthStatus = 'yellow';
            alerts.push(`WiFi weak: ${device.wifi_rssi} dBm`);
        }
        if (device.gps_satellites !== null && device.gps_satellites < 4) {
            if (healthStatus !== 'red')
                healthStatus = 'yellow';
            alerts.push(`GPS weak: ${device.gps_satellites} satellites`);
        }
        console.log(formatLog('✓', `Device health retrieved for device ${deviceId}`));
        return res.status(200).json({
            message: 'Device health status retrieved successfully',
            device: {
                device_id: device.device_id,
                serial_number: device.serial_number,
                health_status: healthStatus,
                active_alerts: alerts,
                hardware_metrics: {
                    battery_level: device.battery_level,
                    battery_last_update: device.battery_last_update,
                    is_charging: device.is_charging,
                    wifi_rssi: device.wifi_rssi,
                    gps_satellites: device.gps_satellites,
                    health_last_update: device.health_last_update,
                    firmware_version: device.firmware_version
                },
                caregiver_info: {
                    name: device.caregiver_name || 'N/A',
                    email: device.caregiver_email || 'N/A',
                    phone_number: device.caregiver_phone || 'N/A',
                    relationship: device.caregiver_relationship || 'N/A'
                },
                blind_person_info: {
                    full_name: device.blind_full_name || 'N/A',
                    age: device.blind_age || 'N/A',
                    phone_number: device.blind_phone_number || 'N/A'
                },
                emergency_contact: contactData?.[0] || null
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to get device health'));
        return res.status(500).json({
            message: 'Failed to retrieve device health',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceHealth = getDeviceHealth;
/**
 * GET /api/admin/devices/:deviceId/health-history
 * Get historical health data for graphs (last 24 hours by default)
 * Query params: ?hours=24
 */
const getDeviceHealthHistory = async (req, res) => {
    const { deviceId } = req.params;
    const hours = parseInt(req.query.hours) || 24;
    if (!deviceId) {
        return res.status(400).json({ message: 'Device ID is required' });
    }
    try {
        // Get historical health data
        const [history] = await (0, db_1.query)(`
            SELECT 
                id,
                device_id,
                battery_level,
                battery_is_charging,
                wifi_rssi,
                gps_satellites,
                device_uptime,
                free_ram,
                timestamp
            FROM device_health
            WHERE device_id = ? AND timestamp > DATE_SUB(NOW(), INTERVAL ? HOUR)
            ORDER BY timestamp ASC
        `, [deviceId, hours]);
        // Get current status
        const [current] = await (0, db_1.query)(`
            SELECT 
                battery_level,
                battery_last_update,
                is_charging,
                wifi_rssi,
                gps_satellites,
                health_last_update
            FROM device WHERE device_id = ?
        `, [deviceId]);
        console.log(formatLog('✓', `Device health history retrieved for device ${deviceId} (${hours}h)`));
        return res.status(200).json({
            message: 'Device health history retrieved successfully',
            device_id: deviceId,
            hours,
            current_status: current?.[0] || {},
            history: history || [],
            record_count: (history || []).length
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to get device health history'));
        return res.status(500).json({
            message: 'Failed to retrieve device health history',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceHealthHistory = getDeviceHealthHistory;
/**
 * GET /api/admin/devices/:deviceId/alerts
 * Get active and recent alerts for a device
 * Query params: ?limit=20 (default)
 */
const getDeviceAlerts = async (req, res) => {
    const { deviceId } = req.params;
    const limit = parseInt(req.query.limit) || 20;
    if (!deviceId) {
        return res.status(400).json({ message: 'Device ID is required' });
    }
    try {
        // Get unacknowledged alerts
        const [activeAlerts] = await (0, db_1.query)(`
            SELECT 
                alert_id,
                alert_type,
                severity,
                message,
                data,
                created_at
            FROM device_alerts
            WHERE device_id = ? AND is_acknowledged = 0
            ORDER BY created_at DESC
        `, [deviceId]);
        // Get recent alerts (acknowledged or not)
        const [recentAlerts] = await (0, db_1.query)(`
            SELECT 
                alert_id,
                alert_type,
                severity,
                message,
                data,
                is_acknowledged,
                acknowledged_at,
                created_at
            FROM device_alerts
            WHERE device_id = ?
            ORDER BY created_at DESC
            LIMIT ?
        `, [deviceId, limit]);
        console.log(formatLog('✓', `Device alerts retrieved for device ${deviceId}`));
        return res.status(200).json({
            message: 'Device alerts retrieved successfully',
            device_id: deviceId,
            active_alert_count: (activeAlerts || []).length,
            active_alerts: activeAlerts || [],
            recent_alerts: recentAlerts || [],
            total_alert_count: (recentAlerts || []).length
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to get device alerts'));
        return res.status(500).json({
            message: 'Failed to retrieve device alerts',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceAlerts = getDeviceAlerts;
/**
 * POST /api/admin/alerts/:alertId/acknowledge
 * Mark an alert as acknowledged by admin
 */
const acknowledgeAlert = async (req, res) => {
    const { alertId } = req.params;
    const adminUserId = req.user?.userId;
    if (!alertId || !adminUserId) {
        return res.status(400).json({ message: 'Alert ID and admin user required' });
    }
    try {
        const [result] = await (0, db_1.query)(`
            UPDATE device_alerts
            SET is_acknowledged = 1, 
                acknowledged_by = ?, 
                acknowledged_at = NOW()
            WHERE alert_id = ?
        `, [adminUserId, alertId]);
        console.log(formatLog('✓', `Alert ${alertId} acknowledged by admin ${adminUserId}`));
        return res.status(200).json({
            message: 'Alert acknowledged successfully',
            alert_id: alertId,
            acknowledged_at: new Date().toISOString()
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to acknowledge alert'));
        return res.status(500).json({
            message: 'Failed to acknowledge alert',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.acknowledgeAlert = acknowledgeAlert;
/**
 * GET /api/admin/dashboard/device-stats
 * Get overall device health statistics for dashboard
 */
const getDashboardDeviceStats = async (req, res) => {
    try {
        // Get device counts by health status
        const [healthStats] = await (0, db_1.query)(`
            SELECT 
                SUM(CASE WHEN battery_level IS NULL THEN 1 ELSE 0 END) as no_data_count,
                SUM(CASE WHEN battery_level > 30 AND wifi_rssi > -70 AND (gps_satellites IS NULL OR gps_satellites >= 4) THEN 1 ELSE 0 END) as healthy_count,
                SUM(CASE WHEN (battery_level BETWEEN 10 AND 30) OR (wifi_rssi AND wifi_rssi < -70) OR (gps_satellites IS NOT NULL AND gps_satellites < 4) THEN 1 ELSE 0 END) as warning_count,
                SUM(CASE WHEN battery_level < 10 THEN 1 ELSE 0 END) as critical_count
            FROM device
        `);
        // Get active alerts count
        const [alertStats] = await (0, db_1.query)(`
            SELECT 
                SUM(CASE WHEN severity = 'critical' THEN 1 ELSE 0 END) as critical_alerts,
                SUM(CASE WHEN severity = 'warning' THEN 1 ELSE 0 END) as warning_alerts,
                COUNT(*) as total_active_alerts
            FROM device_alerts
            WHERE is_acknowledged = 0
        `);
        console.log(formatLog('📊', 'Dashboard device statistics retrieved'));
        return res.status(200).json({
            message: 'Dashboard device statistics retrieved successfully',
            device_health: {
                healthy: healthStats?.[0]?.healthy_count || 0,
                warning: healthStats?.[0]?.warning_count || 0,
                critical: healthStats?.[0]?.critical_count || 0,
                no_data: healthStats?.[0]?.no_data_count || 0
            },
            alerts: {
                critical: alertStats?.[0]?.critical_alerts || 0,
                warning: alertStats?.[0]?.warning_alerts || 0,
                total_active: alertStats?.[0]?.total_active_alerts || 0
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to get dashboard device statistics'));
        return res.status(500).json({
            message: 'Failed to retrieve dashboard device statistics',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDashboardDeviceStats = getDashboardDeviceStats;
/**
 * GET /api/admin/devices/:deviceId/sensor-status
 * Get latest sensor readings (obstacle, water, vibration)
 */
const getDeviceSensorStatus = async (req, res) => {
    try {
        const { deviceId } = req.params;
        // Get latest sensor events
        const [sensorEvents] = await (0, db_1.query)(`
            SELECT 
                sensor_type,
                sensor_value,
                timestamp,
                ROW_NUMBER() OVER (PARTITION BY sensor_type ORDER BY timestamp DESC) as rn
            FROM sensor_log
            WHERE device_id = ? AND sensor_type IN ('obstacle', 'water_detected', 'vibration')
            ORDER BY timestamp DESC
            LIMIT 20
        `, [deviceId]);
        // Parse and organize by sensor type
        const sensors = {
            obstacle: null,
            water_detected: null,
            vibration: null
        };
        sensorEvents.forEach(event => {
            if (sensors[event.sensor_type] === null) {
                sensors[event.sensor_type] = {
                    type: event.sensor_type,
                    value: event.sensor_value,
                    last_update: event.timestamp,
                    status: event.sensor_type === 'water_detected' ? (event.sensor_value === 'detected' ? '⚠️ Water Detected' : '✓ Dry') : 'detected'
                };
            }
        });
        return res.status(200).json({
            message: 'Sensor status retrieved successfully',
            device_id: deviceId,
            sensors: sensors
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to get sensor status'));
        return res.status(500).json({
            message: 'Failed to retrieve sensor status',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceSensorStatus = getDeviceSensorStatus;
/**
 * GET /api/admin/devices/:deviceId/night-reflector-status
 * Get night reflector status (dark/light detection)
 */
const getDeviceNightReflectorStatus = async (req, res) => {
    try {
        const { deviceId } = req.params;
        // Get latest night reflector event
        const [reflectorEvents] = await (0, db_1.query)(`
            SELECT 
                status,
                payload,
                timestamp
            FROM night_reflector_status
            WHERE device_id = ?
            ORDER BY timestamp DESC
            LIMIT 1
        `, [deviceId]);
        if (!reflectorEvents || reflectorEvents.length === 0) {
            return res.status(200).json({
                message: 'No night reflector data available',
                device_id: deviceId,
                status: null
            });
        }
        const event = reflectorEvents[0];
        let payload = { brightness_level: 'unknown', ldr_value: 'unknown' };
        try {
            payload = typeof event.payload === 'string'
                ? JSON.parse(event.payload)
                : event.payload || payload;
        }
        catch (e) {
            // Keep default if parsing fails
        }
        return res.status(200).json({
            message: 'Night reflector status retrieved successfully',
            device_id: deviceId,
            status: {
                type: event.status,
                indicator: event.status === 'on' ? '🌙 Dark Detected (LED ON)' : '☀️ Light Detected (LED OFF)',
                brightness: payload.brightness_level || 'N/A',
                ldr_value: payload.ldr_value || 'N/A',
                last_update: event.timestamp
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to get night reflector status'));
        return res.status(500).json({
            message: 'Failed to retrieve night reflector status',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceNightReflectorStatus = getDeviceNightReflectorStatus;
/**
 * GET /api/admin/devices/:deviceId/gsm-status
 * Get GSM/SMS network status
 */
const getDeviceGsmStatus = async (req, res) => {
    try {
        const { deviceId } = req.params;
        // Get latest GSM status event
        const [gsmEvents] = await (0, db_1.query)(`
            SELECT 
                sensor_value,
                timestamp
            FROM sensor_log
            WHERE device_id = ? AND sensor_type = 'gsm_status'
            ORDER BY timestamp DESC
            LIMIT 1
        `, [deviceId]);
        if (!gsmEvents || gsmEvents.length === 0) {
            return res.status(200).json({
                message: 'No GSM status data available',
                device_id: deviceId,
                status: null
            });
        }
        const event = gsmEvents[0];
        let parsedValue = { signal: 'unknown', status: 'unknown' };
        try {
            parsedValue = typeof event.sensor_value === 'string'
                ? JSON.parse(event.sensor_value)
                : event.sensor_value;
        }
        catch (e) {
            // Keep default if parsing fails
        }
        return res.status(200).json({
            message: 'GSM/SMS status retrieved successfully',
            device_id: deviceId,
            status: {
                signal: parsedValue.signal || 'unknown',
                network: parsedValue.status || 'unknown',
                indicator: parsedValue.status === 'connected' ? '📶 Connected' : '❌ Disconnected',
                last_update: event.timestamp
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to get GSM status'));
        return res.status(500).json({
            message: 'Failed to retrieve GSM status',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceGsmStatus = getDeviceGsmStatus;
/**
 * GET /api/admin/devices/:deviceId/location
 * Get latest device location
 */
const getDeviceLocation = async (req, res) => {
    try {
        const { deviceId } = req.params;
        // Get latest location (privacy: only accuracy, no coordinates or movement data)
        const [locationEvents] = await (0, db_1.query)(`
            SELECT 
                accuracy,
                timestamp
            FROM location_log
            WHERE device_id = ?
            ORDER BY timestamp DESC
            LIMIT 1
        `, [deviceId]);
        if (!locationEvents || locationEvents.length === 0) {
            return res.status(200).json({
                message: 'No location data available',
                device_id: deviceId,
                location: null
            });
        }
        const event = locationEvents[0];
        return res.status(200).json({
            message: 'Location retrieved successfully',
            device_id: deviceId,
            location: {
                accuracy: event.accuracy ? `±${event.accuracy.toFixed(2)}m` : 'N/A',
                last_update: event.timestamp
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to get location'));
        return res.status(500).json({
            message: 'Failed to retrieve location',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceLocation = getDeviceLocation;
exports.default = {
    listDevices: exports.listDevices,
    getDeviceStatus: exports.getDeviceStatus,
    activateDevice: exports.activateDevice,
    deactivateDevice: exports.deactivateDevice,
    getDeviceStats: exports.getDeviceStats,
    getDeviceHealth: exports.getDeviceHealth,
    getDeviceHealthHistory: exports.getDeviceHealthHistory,
    getDeviceAlerts: exports.getDeviceAlerts,
    acknowledgeAlert: exports.acknowledgeAlert,
    getDashboardDeviceStats: exports.getDashboardDeviceStats,
    getDeviceSensorStatus: exports.getDeviceSensorStatus,
    getDeviceNightReflectorStatus: exports.getDeviceNightReflectorStatus,
    getDeviceGsmStatus: exports.getDeviceGsmStatus,
    getDeviceLocation: exports.getDeviceLocation
};
