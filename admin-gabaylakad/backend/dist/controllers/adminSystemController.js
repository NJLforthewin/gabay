"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSystemHealth = exports.getDeviceDiagnostics = exports.getAuditLog = exports.getSystemOverview = void 0;
const db_1 = require("../utils/db");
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
 * GET /api/admin/system/overview
 * Get comprehensive system overview (no location data, only device diagnostics)
 */
const getSystemOverview = async (req, res) => {
    try {
        // Device statistics
        const [deviceStats] = await (0, db_1.query)(`
            SELECT 
                COUNT(*) as total_devices,
                SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_devices,
                SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as inactive_devices,
                SUM(CASE WHEN device_id IN (SELECT device_id FROM user WHERE is_verified = 1) THEN 1 ELSE 0 END) as devices_in_use
            FROM device
        `);
        // User statistics
        const [userStats] = await (0, db_1.query)(`
            SELECT 
                COUNT(*) as total_users,
                SUM(CASE WHEN is_verified = 1 AND deleted_at IS NULL THEN 1 ELSE 0 END) as verified_users,
                SUM(CASE WHEN is_verified = 0 AND deleted_at IS NULL THEN 1 ELSE 0 END) as unverified_users,
                SUM(CASE WHEN user_type = 'super_admin' THEN 1 ELSE 0 END) as admin_users,
                SUM(CASE WHEN user_type = 'blind_user' AND deleted_at IS NULL THEN 1 ELSE 0 END) as blind_users,
                SUM(CASE WHEN user_type = 'caregiver' AND deleted_at IS NULL THEN 1 ELSE 0 END) as caregiver_users,
                SUM(CASE WHEN deleted_at IS NOT NULL THEN 1 ELSE 0 END) as archived_users
            FROM user
        `);
        // Recent activity (last 24 hours) - NO LOCATION DATA
        const [recentActivity] = await (0, db_1.query)(`
            SELECT 
                COUNT(*) as activity_count,
                COUNT(DISTINCT device_id) as active_device_count
            FROM activity_log
            WHERE timestamp > DATE_SUB(NOW(), INTERVAL 24 HOUR)
        `);
        // Battery statistics - diagnostic info only
        const [batteryStats] = await (0, db_1.query)(`
            SELECT 
                device_id,
                MAX(battery_level) as max_battery,
                MIN(battery_level) as min_battery,
                AVG(battery_level) as avg_battery,
                MAX(timestamp) as last_update
            FROM battery_status
            WHERE timestamp > DATE_SUB(NOW(), INTERVAL 7 DAY)
            GROUP BY device_id
            ORDER BY avg_battery ASC
            LIMIT 10
        `);
        // System health check
        const [dbConnection] = await (0, db_1.query)('SELECT 1 as connection_ok');
        const systemHealth = {
            database: dbConnection ? 'healthy' : 'unhealthy',
            timestamp: new Date().toISOString()
        };
        console.log(formatLog('✓', 'System overview retrieved'));
        return res.status(200).json({
            message: 'System overview retrieved successfully',
            overview: {
                devices: deviceStats?.[0] || {},
                users: userStats?.[0] || {},
                recentActivity: recentActivity?.[0] || {},
                batteryStatus: batteryStats || [],
                systemHealth
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to get system overview'));
        return res.status(500).json({
            message: 'Failed to retrieve system overview',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getSystemOverview = getSystemOverview;
/**
 * GET /api/admin/system/audit-log
 * Get audit log of admin activities
 */
const getAuditLog = async (req, res) => {
    const limit = parseInt(req.query.limit) || 100;
    const offset = parseInt(req.query.offset) || 0;
    const action = req.query.action;
    try {
        let whereClause = '';
        const params = [];
        if (action) {
            whereClause = 'WHERE action = ?';
            params.push(action);
        }
        const [auditLogs] = await (0, db_1.query)(`
            SELECT 
                aal.audit_id,
                aal.admin_user_id,
                u.email as admin_email,
                u.name as admin_name,
                aal.action,
                aal.target_type,
                aal.target_id,
                aal.target_details,
                aal.timestamp
            FROM admin_audit_log aal
            LEFT JOIN user u ON aal.admin_user_id = u.user_id
            ${whereClause}
            ORDER BY aal.timestamp DESC
            LIMIT ? OFFSET ?
        `, [...params, limit, offset]);
        const [countResult] = await (0, db_1.query)(`
            SELECT COUNT(*) as total FROM admin_audit_log ${whereClause}
        `, params);
        const total = countResult?.[0]?.total || 0;
        console.log(formatLog('📋', `Audit log retrieved (${auditLogs?.length || 0} records)`));
        return res.status(200).json({
            message: 'Audit log retrieved successfully',
            pagination: {
                limit,
                offset,
                total,
                pages: Math.ceil(total / limit)
            },
            auditLogs: auditLogs || []
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to get audit log'));
        return res.status(500).json({
            message: 'Failed to retrieve audit log',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getAuditLog = getAuditLog;
/**
 * GET /api/admin/system/device-diagnostics
 * Get device-level diagnostics (no location data)
 */
const getDeviceDiagnostics = async (req, res) => {
    const deviceId = req.query.deviceId;
    try {
        if (deviceId) {
            // Single device diagnostics
            const [device] = await (0, db_1.query)(`
                SELECT 
                    d.device_id,
                    d.serial_number,
                    d.is_active,
                    d.created_at,
                    d.updated_at
                FROM device d
                WHERE d.device_id = ?
            `, [deviceId]);
            if (!device || device.length === 0) {
                return res.status(404).json({ message: 'Device not found' });
            }
            // Get latest sensor readings (no location)
            const [sensorData] = await (0, db_1.query)(`
                SELECT 
                    event_type,
                    timestamp
                FROM activity_log
                WHERE device_id = ?
                ORDER BY timestamp DESC
                LIMIT 50
            `, [deviceId]);
            // Get battery trend
            const [batteryTrend] = await (0, db_1.query)(`
                SELECT 
                    battery_level,
                    timestamp
                FROM battery_status
                WHERE device_id = ?
                ORDER BY timestamp DESC
                LIMIT 30
            `, [deviceId]);
            console.log(formatLog('✓', `Device diagnostics retrieved for device ${deviceId}`));
            return res.status(200).json({
                message: 'Device diagnostics retrieved successfully',
                diagnostics: {
                    device: device?.[0] || {},
                    sensorData: sensorData || [],
                    batteryTrend: batteryTrend || []
                }
            });
        }
        else {
            // All devices diagnostics summary
            const [allDevices] = await (0, db_1.query)(`
                SELECT 
                    d.device_id,
                    d.serial_number,
                    d.is_active,
                    COUNT(*) as activity_count,
                    MAX(al.timestamp) as last_activity,
                    MAX(bs.battery_level) as latest_battery_level
                FROM device d
                LEFT JOIN activity_log al ON d.device_id = al.device_id AND al.timestamp > DATE_SUB(NOW(), INTERVAL 7 DAY)
                LEFT JOIN battery_status bs ON d.device_id = bs.device_id
                GROUP BY d.device_id, d.serial_number, d.is_active
                ORDER BY d.device_id
            `);
            console.log(formatLog('📊', `Device diagnostics retrieved for ${allDevices?.length || 0} devices`));
            return res.status(200).json({
                message: 'Device diagnostics retrieved successfully',
                deviceCount: allDevices?.length || 0,
                diagnostics: allDevices || []
            });
        }
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to get device diagnostics'));
        return res.status(500).json({
            message: 'Failed to retrieve device diagnostics',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getDeviceDiagnostics = getDeviceDiagnostics;
/**
 * GET /api/admin/system/health
 * Get system health status
 */
const getSystemHealth = async (req, res) => {
    try {
        const checks = {
            database: false,
            dataIntegrity: false,
            recentActivity: false
        };
        // Database connectivity check
        try {
            const [result] = await (0, db_1.query)('SELECT 1 as ok');
            checks.database = !!result;
        }
        catch {
            checks.database = false;
        }
        // Data integrity check
        try {
            const [orphanedUsers] = await (0, db_1.query)(`
                SELECT COUNT(*) as count FROM user 
                WHERE device_id IS NOT NULL 
                AND device_id NOT IN (SELECT device_id FROM device)
            `);
            checks.dataIntegrity = orphanedUsers?.[0]?.count === 0;
        }
        catch {
            checks.dataIntegrity = false;
        }
        // Recent activity check (last 24 hours)
        try {
            const [recent] = await (0, db_1.query)(`
                SELECT COUNT(*) as count FROM activity_log 
                WHERE timestamp > DATE_SUB(NOW(), INTERVAL 24 HOUR)
            `);
            checks.recentActivity = recent?.[0]?.count > 0;
        }
        catch {
            checks.recentActivity = false;
        }
        const allHealthy = Object.values(checks).every(v => v === true);
        console.log(formatLog(allHealthy ? '✓' : '⚠️', `System health check completed`));
        return res.status(200).json({
            message: 'System health check completed',
            healthy: allHealthy,
            checks,
            timestamp: new Date().toISOString()
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to get system health'));
        return res.status(500).json({
            message: 'Failed to retrieve system health',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getSystemHealth = getSystemHealth;
exports.default = {
    getSystemOverview: exports.getSystemOverview,
    getAuditLog: exports.getAuditLog,
    getDeviceDiagnostics: exports.getDeviceDiagnostics,
    getSystemHealth: exports.getSystemHealth
};
