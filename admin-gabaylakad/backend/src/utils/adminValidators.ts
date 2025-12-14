/**
 * Admin Operation Validators
 * Validates all admin operations against business logic and constraints
 * Prevents operations that could corrupt data or create inconsistencies
 */

import { getDeviceDetails, getUserDetails, getDeviceActiveUsers, isDeviceInUse } from './db';

interface ValidationResult {
    valid: boolean;
    error?: string;
    warnings: string[];
    data?: any;
}

/**
 * Validate user verification operation
 * Ensures user has valid device and device is available
 */
export async function validateUserVerification(userId: string | number): Promise<ValidationResult> {
    const warnings: string[] = [];
    
    try {
        const user = await getUserDetails(userId);
        
        if (!user) {
            return { valid: false, error: 'User not found', warnings: [] };
        }
        
        if (user.is_verified) {
            return { valid: false, error: 'User is already verified', warnings: [] };
        }
        
        // User must have a device assigned
        if (!user.device_id) {
            return { 
                valid: false, 
                error: 'User has no device assigned. Cannot verify without device.',
                warnings: [] 
            };
        }
        
        // Device must exist
        const device = await getDeviceDetails(user.device_id);
        if (!device) {
            return { 
                valid: false, 
                error: `Assigned device (${user.device_id}) does not exist`, 
                warnings: [] 
            };
        }
        
        // Device must be active
        if (!device.is_active) {
            return { 
                valid: false, 
                error: `Assigned device (${user.device_id}) is deactivated. Cannot verify user.`, 
                warnings: [] 
            };
        }
        
        // Check if device is already in use
        if (await isDeviceInUse(user.device_id, Number(userId))) {
            return { 
                valid: false, 
                error: `Device is already assigned to another verified user. Cannot verify.`, 
                warnings: [] 
            };
        }
        
        return { 
            valid: true, 
            warnings,
            data: { user, device }
        };
    } catch (error) {
        return { 
            valid: false, 
            error: `Validation failed: ${error instanceof Error ? error.message : String(error)}`, 
            warnings: [] 
        };
    }
}

/**
 * Validate device deactivation operation
 * Ensures no active users depend on this device
 */
export async function validateDeviceDeactivation(deviceId: string | number): Promise<ValidationResult> {
    const warnings: string[] = [];
    
    try {
        const device = await getDeviceDetails(deviceId);
        
        if (!device) {
            return { valid: false, error: 'Device not found', warnings: [] };
        }
        
        if (!device.is_active) {
            return { valid: false, error: 'Device is already deactivated', warnings: [] };
        }
        
        // Check for active verified users on this device
        const activeUsers = await getDeviceActiveUsers(deviceId);
        if (activeUsers.length > 0) {
            return { 
                valid: false, 
                error: `Device has ${activeUsers.length} active verified user(s). Cannot deactivate while in use.`,
                warnings: activeUsers.map(u => `User ${u.user_id} (${u.email}) is verified on this device`)
            };
        }
        
        if (activeUsers.length > 0) {
            warnings.push(`⚠️ Device has ${activeUsers.length} unverified user(s) registered`);
        }
        
        return { 
            valid: true, 
            warnings,
            data: { device, affectedUsers: activeUsers }
        };
    } catch (error) {
        return { 
            valid: false, 
            error: `Validation failed: ${error instanceof Error ? error.message : String(error)}`, 
            warnings: [] 
        };
    }
}

/**
 * Validate device activation operation
 * Ensures device can be safely activated
 */
export async function validateDeviceActivation(deviceId: string | number): Promise<ValidationResult> {
    const warnings: string[] = [];
    
    try {
        const device = await getDeviceDetails(deviceId);
        
        if (!device) {
            return { valid: false, error: 'Device not found', warnings: [] };
        }
        
        if (device.is_active) {
            return { valid: false, error: 'Device is already active', warnings: [] };
        }
        
        if (!device.serial_number) {
            warnings.push('⚠️ Device has no serial number assigned');
        }
        
        return { 
            valid: true, 
            warnings,
            data: { device }
        };
    } catch (error) {
        return { 
            valid: false, 
            error: `Validation failed: ${error instanceof Error ? error.message : String(error)}`, 
            warnings: [] 
        };
    }
}

/**
 * Validate user promotion to admin
 */
export async function validateUserPromotion(userId: string | number): Promise<ValidationResult> {
    const warnings: string[] = [];
    
    try {
        const user = await getUserDetails(userId);
        
        if (!user) {
            return { valid: false, error: 'User not found', warnings: [] };
        }
        
        if (user.is_system_admin) {
            return { valid: false, error: 'User is already an admin', warnings: [] };
        }
        
        if (!user.is_verified) {
            warnings.push('⚠️ User is not verified. Recommend verifying before promoting.');
        }
        
        return { 
            valid: true, 
            warnings,
            data: { user }
        };
    } catch (error) {
        return { 
            valid: false, 
            error: `Validation failed: ${error instanceof Error ? error.message : String(error)}`, 
            warnings: [] 
        };
    }
}

/**
 * Validate user demotion from admin
 */
export async function validateUserDemotion(userId: string | number, adminUserId: number): Promise<ValidationResult> {
    const warnings: string[] = [];
    
    try {
        // Cannot demote yourself
        if (Number(userId) === adminUserId) {
            return { 
                valid: false, 
                error: 'Cannot demote yourself', 
                warnings: [] 
            };
        }
        
        const user = await getUserDetails(userId);
        
        if (!user) {
            return { valid: false, error: 'User not found', warnings: [] };
        }
        
        if (!user.is_system_admin) {
            return { valid: false, error: 'User is not an admin', warnings: [] };
        }
        
        return { 
            valid: true, 
            warnings,
            data: { user }
        };
    } catch (error) {
        return { 
            valid: false, 
            error: `Validation failed: ${error instanceof Error ? error.message : String(error)}`, 
            warnings: [] 
        };
    }
}

/**
 * Format validation result for API response
 */
export function formatValidationError(result: ValidationResult): string {
    let message = result.error || 'Validation failed';
    if (result.warnings.length > 0) {
        message += '\n\nWarnings:\n' + result.warnings.map(w => `• ${w}`).join('\n');
    }
    return message;
}
