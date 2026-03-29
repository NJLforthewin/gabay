/**
 * Admin Audit Logger
 * Tracks all admin operations with full context and impact assessment
 * Enables complete audit trail for compliance and debugging
 */

import { query } from './db';

export interface AdminActionLog {
    adminUserId: number;
    action: string;
    targetType: 'user' | 'device' | 'system';
    targetId: number | null;
    targetDetails: Record<string, any>;
    impactSummary?: string;
    affectedRecords?: number;
    warnings?: string[];
    success: boolean;
    errorMessage?: string;
}

const formatLog = (emoji: string, message: string): string => {
    const now = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    return `${now} [AUDIT]: ${emoji} [admin]: ${message}`;
};

/**
 * Log successful admin action with impact details
 */
export async function logAdminActionWithImpact(
    adminUserId: number,
    action: string,
    targetType: 'user' | 'device' | 'system',
    targetId: number | null,
    targetDetails: Record<string, any>,
    impactSummary?: string,
    affectedRecords?: number
): Promise<void> {
    try {
        const detailsJson = JSON.stringify(targetDetails);
        const impact = impactSummary || 'No additional impact';
        
        await query(
            `INSERT INTO admin_audit_log 
            (admin_user_id, action, target_type, target_id, target_details, impact_summary, affected_records)
            VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [adminUserId, action, targetType, targetId, detailsJson, impact, affectedRecords || 0]
        );
        
        console.log(formatLog('✓', `${action} on ${targetType} #${targetId} by admin ${adminUserId}. Impact: ${impact}`));
    } catch (error) {
        console.error(formatLog('❌', `Failed to log audit: ${error instanceof Error ? error.message : String(error)}`));
    }
}

/**
 * Log failed admin action with error details
 */
export async function logAdminActionFailure(
    adminUserId: number,
    action: string,
    targetType: 'user' | 'device' | 'system',
    targetId: number | null,
    errorMessage: string,
    attemptedData?: Record<string, any>
): Promise<void> {
    try {
        const detailsJson = JSON.stringify({
            error: errorMessage,
            attempted_data: attemptedData || {}
        });
        
        await query(
            `INSERT INTO admin_audit_log 
            (admin_user_id, action, target_type, target_id, target_details, impact_summary)
            VALUES ($1, $2, $3, $4, $5, $6)`,
            [adminUserId, `${action}_FAILED`, targetType, targetId, detailsJson, `Failed: ${errorMessage}`]
        );
        
        console.log(formatLog('⚠️', `${action} FAILED on ${targetType} #${targetId}. Error: ${errorMessage}`));
    } catch (error) {
        console.error(formatLog('❌', `Failed to log audit failure: ${error instanceof Error ? error.message : String(error)}`));
    }
}

/**
 * Log user verification with device details
 */
export async function logUserVerification(
    adminUserId: number,
    userId: number,
    userData: Record<string, any>,
    deviceData: Record<string, any>
): Promise<void> {
    await logAdminActionWithImpact(
        adminUserId,
        'USER_VERIFIED',
        'user',
        userId,
        {
            email: userData.email,
            name: userData.name,
            device_id: deviceData.device_id,
            device_serial: deviceData.serial_number
        },
        `User can now login and use device ${deviceData.serial_number}`,
        1
    );
}

/**
 * Log device deactivation with user impact
 */
export async function logDeviceDeactivation(
    adminUserId: number,
    deviceId: number,
    deviceData: Record<string, any>,
    reason?: string
): Promise<void> {
    await logAdminActionWithImpact(
        adminUserId,
        'DEVICE_DEACTIVATED',
        'device',
        deviceId,
        {
            serial_number: deviceData.serial_number,
            reason: reason || 'No reason provided',
            timestamp: new Date().toISOString()
        },
        `Device ${deviceData.serial_number} deactivated. No new users can register.`,
        0
    );
}

/**
 * Log device activation
 */
export async function logDeviceActivation(
    adminUserId: number,
    deviceId: number,
    deviceData: Record<string, any>
): Promise<void> {
    await logAdminActionWithImpact(
        adminUserId,
        'DEVICE_ACTIVATED',
        'device',
        deviceId,
        {
            serial_number: deviceData.serial_number,
            timestamp: new Date().toISOString()
        },
        `Device ${deviceData.serial_number} is now active. Users can register.`,
        0
    );
}

/**
 * Log user promotion to admin
 */
export async function logUserPromotion(
    adminUserId: number,
    userId: number,
    userData: Record<string, any>
): Promise<void> {
    await logAdminActionWithImpact(
        adminUserId,
        'USER_PROMOTED_ADMIN',
        'user',
        userId,
        {
            email: userData.email,
            name: userData.name,
            timestamp: new Date().toISOString()
        },
        `User promoted to admin. Now has full system access.`,
        1
    );
}

/**
 * Log user demotion from admin
 */
export async function logUserDemotion(
    adminUserId: number,
    userId: number,
    userData: Record<string, any>
): Promise<void> {
    await logAdminActionWithImpact(
        adminUserId,
        'USER_DEMOTED_ADMIN',
        'user',
        userId,
        {
            email: userData.email,
            name: userData.name,
            timestamp: new Date().toISOString()
        },
        `User demoted from admin. System access revoked.`,
        1
    );
}

/**
 * Get audit log for a specific user's actions
 */
export async function getAdminAuditLog(
    adminUserId?: number,
    limit: number = 100,
    offset: number = 0
): Promise<any[]> {
    try {
        let sql = 'SELECT * FROM admin_audit_log';
        const params: any[] = [];
        
        if (adminUserId) {
            sql += ' WHERE admin_user_id = $1';
            params.push(adminUserId);
        }
        
        sql += ' ORDER BY created_at DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
        params.push(limit, offset);
        
        const result = await query(sql, params);
        return result.rows as any[];
    } catch (error) {
        console.error(formatLog('❌', `Failed to retrieve audit log: ${error instanceof Error ? error.message : String(error)}`));
        return [];
    }
}

/**
 * Check for suspicious admin activity patterns
 * Returns warnings if unusual patterns detected
 */
export async function checkSuspiciousActivity(
    adminUserId: number,
    timeWindowMinutes: number = 60
): Promise<string[]> {
    const warnings: string[] = [];
    
    try {
        // Check for high action frequency
        const recentActionsResult = await query(
            `SELECT COUNT(*) as count FROM admin_audit_log 
            WHERE admin_user_id = $1 AND created_at > (NOW() - ($2::text || ' minutes')::interval)`,
            [adminUserId, timeWindowMinutes]
        );
        
        const actionCount = (recentActionsResult.rows?.[0] as any)?.count || 0;
        if (actionCount > 20) {
            warnings.push(`⚠️ High action frequency: ${actionCount} actions in last ${timeWindowMinutes} minutes`);
        }
        
        // Check for device deactivations
        const deactivationsResult = await query(
            `SELECT COUNT(*) as count FROM admin_audit_log 
            WHERE admin_user_id = $1 AND action = 'DEVICE_DEACTIVATED' 
            AND created_at > (NOW() - ($2::text || ' minutes')::interval)`,
            [adminUserId, timeWindowMinutes]
        );
        
        const deactivationCount = (deactivationsResult.rows?.[0] as any)?.count || 0;
        if (deactivationCount > 5) {
            warnings.push(`⚠️ Multiple device deactivations: ${deactivationCount} in last ${timeWindowMinutes} minutes`);
        }
        
        return warnings;
    } catch (error) {
        console.error(formatLog('❌', `Failed to check suspicious activity: ${error instanceof Error ? error.message : String(error)}`));
        return [];
    }
}
