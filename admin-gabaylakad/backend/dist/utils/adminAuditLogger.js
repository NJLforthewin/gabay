"use strict";
/**
 * Admin Audit Logger
 * Tracks all admin operations with full context and impact assessment
 * Enables complete audit trail for compliance and debugging
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.logAdminActionWithImpact = logAdminActionWithImpact;
exports.logAdminActionFailure = logAdminActionFailure;
exports.logUserVerification = logUserVerification;
exports.logDeviceDeactivation = logDeviceDeactivation;
exports.logDeviceActivation = logDeviceActivation;
exports.logUserPromotion = logUserPromotion;
exports.logUserDemotion = logUserDemotion;
exports.getAdminAuditLog = getAdminAuditLog;
exports.checkSuspiciousActivity = checkSuspiciousActivity;
const db_1 = require("./db");
const formatLog = (emoji, message) => {
    const now = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    return `${now} [AUDIT]: ${emoji} [admin]: ${message}`;
};
/**
 * Log successful admin action with impact details
 */
async function logAdminActionWithImpact(adminUserId, action, targetType, targetId, targetDetails, impactSummary, affectedRecords) {
    try {
        const detailsJson = JSON.stringify(targetDetails);
        const impact = impactSummary || 'No additional impact';
        await (0, db_1.query)(`INSERT INTO admin_audit_log 
            (admin_user_id, action, target_type, target_id, target_details, impact_summary, affected_records)
            VALUES ($1, $2, $3, $4, $5, $6, $7)`, [adminUserId, action, targetType, targetId, detailsJson, impact, affectedRecords || 0]);
        console.log(formatLog('✓', `${action} on ${targetType} #${targetId} by admin ${adminUserId}. Impact: ${impact}`));
    }
    catch (error) {
        console.error(formatLog('❌', `Failed to log audit: ${error instanceof Error ? error.message : String(error)}`));
    }
}
/**
 * Log failed admin action with error details
 */
async function logAdminActionFailure(adminUserId, action, targetType, targetId, errorMessage, attemptedData) {
    try {
        const detailsJson = JSON.stringify({
            error: errorMessage,
            attempted_data: attemptedData || {}
        });
        await (0, db_1.query)(`INSERT INTO admin_audit_log 
            (admin_user_id, action, target_type, target_id, target_details, impact_summary)
            VALUES ($1, $2, $3, $4, $5, $6)`, [adminUserId, `${action}_FAILED`, targetType, targetId, detailsJson, `Failed: ${errorMessage}`]);
        console.log(formatLog('⚠️', `${action} FAILED on ${targetType} #${targetId}. Error: ${errorMessage}`));
    }
    catch (error) {
        console.error(formatLog('❌', `Failed to log audit failure: ${error instanceof Error ? error.message : String(error)}`));
    }
}
/**
 * Log user verification with device details
 */
async function logUserVerification(adminUserId, userId, userData, deviceData) {
    await logAdminActionWithImpact(adminUserId, 'USER_VERIFIED', 'user', userId, {
        email: userData.email,
        name: userData.name,
        device_id: deviceData.device_id,
        device_serial: deviceData.serial_number
    }, `User can now login and use device ${deviceData.serial_number}`, 1);
}
/**
 * Log device deactivation with user impact
 */
async function logDeviceDeactivation(adminUserId, deviceId, deviceData, reason) {
    await logAdminActionWithImpact(adminUserId, 'DEVICE_DEACTIVATED', 'device', deviceId, {
        serial_number: deviceData.serial_number,
        reason: reason || 'No reason provided',
        timestamp: new Date().toISOString()
    }, `Device ${deviceData.serial_number} deactivated. No new users can register.`, 0);
}
/**
 * Log device activation
 */
async function logDeviceActivation(adminUserId, deviceId, deviceData) {
    await logAdminActionWithImpact(adminUserId, 'DEVICE_ACTIVATED', 'device', deviceId, {
        serial_number: deviceData.serial_number,
        timestamp: new Date().toISOString()
    }, `Device ${deviceData.serial_number} is now active. Users can register.`, 0);
}
/**
 * Log user promotion to admin
 */
async function logUserPromotion(adminUserId, userId, userData) {
    await logAdminActionWithImpact(adminUserId, 'USER_PROMOTED_ADMIN', 'user', userId, {
        email: userData.email,
        name: userData.name,
        timestamp: new Date().toISOString()
    }, `User promoted to admin. Now has full system access.`, 1);
}
/**
 * Log user demotion from admin
 */
async function logUserDemotion(adminUserId, userId, userData) {
    await logAdminActionWithImpact(adminUserId, 'USER_DEMOTED_ADMIN', 'user', userId, {
        email: userData.email,
        name: userData.name,
        timestamp: new Date().toISOString()
    }, `User demoted from admin. System access revoked.`, 1);
}
/**
 * Get audit log for a specific user's actions
 */
async function getAdminAuditLog(adminUserId, limit = 100, offset = 0) {
    try {
        let sql = 'SELECT * FROM admin_audit_log';
        const params = [];
        if (adminUserId) {
            sql += ' WHERE admin_user_id = $1';
            params.push(adminUserId);
        }
        sql += ' ORDER BY created_at DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
        params.push(limit, offset);
        const result = await (0, db_1.query)(sql, params);
        return result.rows;
    }
    catch (error) {
        console.error(formatLog('❌', `Failed to retrieve audit log: ${error instanceof Error ? error.message : String(error)}`));
        return [];
    }
}
/**
 * Check for suspicious admin activity patterns
 * Returns warnings if unusual patterns detected
 */
async function checkSuspiciousActivity(adminUserId, timeWindowMinutes = 60) {
    const warnings = [];
    try {
        // Check for high action frequency
        const recentActionsResult = await (0, db_1.query)(`SELECT COUNT(*) as count FROM admin_audit_log 
            WHERE admin_user_id = $1 AND created_at > (NOW() - ($2::text || ' minutes')::interval)`, [adminUserId, timeWindowMinutes]);
        const actionCount = recentActionsResult.rows?.[0]?.count || 0;
        if (actionCount > 20) {
            warnings.push(`⚠️ High action frequency: ${actionCount} actions in last ${timeWindowMinutes} minutes`);
        }
        // Check for device deactivations
        const deactivationsResult = await (0, db_1.query)(`SELECT COUNT(*) as count FROM admin_audit_log 
            WHERE admin_user_id = $1 AND action = 'DEVICE_DEACTIVATED' 
            AND created_at > (NOW() - ($2::text || ' minutes')::interval)`, [adminUserId, timeWindowMinutes]);
        const deactivationCount = deactivationsResult.rows?.[0]?.count || 0;
        if (deactivationCount > 5) {
            warnings.push(`⚠️ Multiple device deactivations: ${deactivationCount} in last ${timeWindowMinutes} minutes`);
        }
        return warnings;
    }
    catch (error) {
        console.error(formatLog('❌', `Failed to check suspicious activity: ${error instanceof Error ? error.message : String(error)}`));
        return [];
    }
}
