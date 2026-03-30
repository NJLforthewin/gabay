"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.permanentlyDeleteUser = exports.restoreUser = exports.deleteUser = exports.activateUser = exports.deactivateUser = exports.getUserStats = exports.demoteFromAdmin = exports.promoteToAdmin = exports.verifyUser = exports.getUserDetails = exports.listUsers = void 0;
const logger_1 = __importDefault(require("../utils/logger"));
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
 * GET /api/admin/users
 * List all users with their registration and verification status
 */
const listUsers = async (req, res) => {
    try {
        const result = await (0, db_1.query)(`
            SELECT 
                u.user_id,
                u.email,
                CONCAT(u.first_name, ' ', u.last_name) as display_name,
                u.first_name,
                u.last_name,
                u.phone_number,
                u.is_verified,
                u.created_at,
                u.user_type,
                u.is_system_admin,
                u.relationship,
                u.impairment_level,
                u.is_active,
                u.deleted_at,
                u.restore_by,
                u.deleted_by,
                u.blind_full_name,
                u.blind_age,
                u.blind_phone_number,
                d.device_id,
                d.serial_number,
                d.is_active as device_active
            FROM "user" u
            LEFT JOIN device d ON u.device_id = d.device_id
            ORDER BY u.created_at DESC
        `);
        const users = result.rows;
        logger_1.default.info(formatLog('📋', `Listed ${users.length || 0} users`));
        return res.status(200).json({
            message: 'Users retrieved successfully',
            count: users.length || 0,
            users: users || []
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to list users'));
        return res.status(500).json({
            message: 'Failed to retrieve users',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.listUsers = listUsers;
/**
 * GET /api/admin/users/:userId
 * Get detailed information about a specific user
 */
const getUserDetails = async (req, res) => {
    const { userId } = req.params;
    if (!userId) {
        return res.status(400).json({ message: 'User ID is required' });
    }
    try {
        const result = await (0, db_1.query)(`
            SELECT 
                u.*,
                d.device_id,
                d.serial_number,
                d.is_active as device_active,
                d.created_at as device_created_at
            FROM "user" u
            LEFT JOIN device d ON u.device_id = d.device_id
            WHERE u.user_id = $1
        `, [userId]);
        const users = result.rows;
        if (!users || users.length === 0) {
            return res.status(404).json({ message: 'User not found' });
        }
        const user = users[0];
        // Get recent activity
        const activityResult = await (0, db_1.query)(`
            SELECT event_type, timestamp FROM activity_log 
            WHERE device_id = $1 
            ORDER BY timestamp DESC 
            LIMIT 5
        `, [user.device_id]);
        logger_1.default.info(formatLog('✓', `User details retrieved for user ${userId}`));
        return res.status(200).json({
            message: 'User details retrieved successfully',
            user: {
                ...user,
                recentActivity: activityResult.rows || []
            }
        });
    }
    catch (error) {
        logger_1.default.error(formatLog('❌', 'Failed to get user details'));
        return res.status(500).json({
            message: 'Failed to retrieve user details',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getUserDetails = getUserDetails;
/**
 * POST /api/admin/users/:userId/verify
 * Safely verify a user account with proper validation
 */
const verifyUser = async (req, res) => {
    const { userId } = req.params;
    const adminUserId = Number(req.user?.userId);
    if (!userId || !adminUserId) {
        return res.status(400).json({ message: 'User ID and admin user required' });
    }
    try {
        // Validate user verification preconditions
        const validation = await (0, adminValidators_1.validateUserVerification)(userId);
        if (!validation.valid) {
            logger_1.default.warn(formatLog('⚠️', `Verification blocked: ${validation.error}`));
            await (0, adminAuditLogger_1.logAdminActionFailure)(adminUserId, 'USER_VERIFY', 'user', Number(userId), validation.error || 'Unknown error', { userId });
            return res.status(400).json({
                message: validation.error,
                warnings: validation.warnings
            });
        }
        // Use transaction to safely verify user
        const result = await (0, db_1.transaction)(async (conn) => {
            const userResult = await conn.query('SELECT * FROM "user" WHERE user_id = $1', [userId]);
            const user = userResult.rows[0];
            // Update user verification status
            await conn.query('UPDATE "user" SET is_verified = true WHERE user_id = $1', [userId]);
            return { user, device: validation.data?.device };
        }, 'Failed to verify user');
        // Log the successful verification with impact details
        await (0, adminAuditLogger_1.logUserVerification)(adminUserId, Number(userId), result.user, result.device);
        logger_1.default.info(formatLog('✓', `User ${userId} verified by admin ${adminUserId}`));
        return res.status(200).json({
            message: 'User verified successfully',
            user: {
                user_id: userId,
                email: result.user.email,
                name: result.user.name,
                device_id: result.user.device_id,
                is_verified: true
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to verify user'));
        const adminUserId = Number(req.user?.userId || 0);
        await (0, adminAuditLogger_1.logAdminActionFailure)(adminUserId, 'USER_VERIFY', 'user', Number(userId), error instanceof Error ? error.message : String(error));
        return res.status(500).json({
            message: 'Failed to verify user',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.verifyUser = verifyUser;
/**
 * POST /api/admin/users/:userId/promote-admin
 * Safely promote a user to super admin with validation
 */
const promoteToAdmin = async (req, res) => {
    const { userId } = req.params;
    const adminUserId = Number(req.user?.userId);
    if (!userId || !adminUserId) {
        return res.status(400).json({ message: 'User ID and admin user required' });
    }
    try {
        // Validate promotion preconditions
        const validation = await (0, adminValidators_1.validateUserPromotion)(userId);
        if (!validation.valid) {
            logger_1.default.warn(formatLog('⚠️', `Promotion blocked: ${validation.error}`));
            await (0, adminAuditLogger_1.logAdminActionFailure)(adminUserId, 'USER_PROMOTE_ADMIN', 'user', Number(userId), validation.error || 'Unknown error', { userId });
            return res.status(400).json({
                message: validation.error,
                warnings: validation.warnings
            });
        }
        // Use transaction for safe promotion
        const result = await (0, db_1.transaction)(async (conn) => {
            const userResult = await conn.query('SELECT * FROM "user" WHERE user_id = $1', [userId]);
            const user = userResult.rows[0];
            // Update user to super admin
            await conn.query('UPDATE "user" SET user_type = $1, is_system_admin = true WHERE user_id = $2', ['super_admin', userId]);
            return { user };
        }, 'Failed to promote user to admin');
        // Log the successful promotion
        await (0, adminAuditLogger_1.logUserPromotion)(adminUserId, Number(userId), result.user);
        logger_1.default.info(formatLog('✓', `User ${userId} promoted to admin by ${adminUserId}`));
        return res.status(200).json({
            message: 'User promoted to super admin successfully',
            user: {
                user_id: userId,
                email: result.user.email,
                name: result.user.name,
                user_type: 'super_admin',
                is_system_admin: 1
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to promote user to admin'));
        const adminUserId = Number(req.user?.userId || 0);
        await (0, adminAuditLogger_1.logAdminActionFailure)(adminUserId, 'USER_PROMOTE_ADMIN', 'user', Number(userId), error instanceof Error ? error.message : String(error));
        return res.status(500).json({
            message: 'Failed to promote user',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.promoteToAdmin = promoteToAdmin;
/**
 * POST /api/admin/users/:userId/demote-admin
 * Safely demote a super admin back to caregiver
 */
const demoteFromAdmin = async (req, res) => {
    const { userId } = req.params;
    const adminUserId = Number(req.user?.userId);
    if (!userId || !adminUserId) {
        return res.status(400).json({ message: 'User ID and admin user required' });
    }
    try {
        // Validate demotion preconditions
        const validation = await (0, adminValidators_1.validateUserDemotion)(userId, adminUserId);
        if (!validation.valid) {
            logger_1.default.warn(formatLog('⚠️', `Demotion blocked: ${validation.error}`));
            await (0, adminAuditLogger_1.logAdminActionFailure)(adminUserId, 'USER_DEMOTE_ADMIN', 'user', Number(userId), validation.error || 'Unknown error', { userId });
            return res.status(400).json({
                message: validation.error,
                warnings: validation.warnings
            });
        }
        // Use transaction for safe demotion
        const result = await (0, db_1.transaction)(async (conn) => {
            const userResult = await conn.query('SELECT * FROM "user" WHERE user_id = $1', [userId]);
            const user = userResult.rows[0];
            // Update user to caregiver
            await conn.query('UPDATE "user" SET user_type = $1, is_system_admin = false WHERE user_id = $2', ['caregiver', userId]);
            return { user };
        }, 'Failed to demote user from admin');
        // Log the successful demotion
        await (0, adminAuditLogger_1.logUserDemotion)(adminUserId, Number(userId), result.user);
        logger_1.default.info(formatLog('✓', `User ${userId} demoted from admin by ${adminUserId}`));
        return res.status(200).json({
            message: 'User demoted successfully',
            user: {
                user_id: userId,
                email: result.user.email,
                name: result.user.name,
                user_type: 'caregiver',
                is_system_admin: 0
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to demote user'));
        const adminUserId = Number(req.user?.userId || 0);
        await (0, adminAuditLogger_1.logAdminActionFailure)(adminUserId, 'USER_DEMOTE_ADMIN', 'user', Number(userId), error instanceof Error ? error.message : String(error));
        return res.status(500).json({
            message: 'Failed to demote user',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.demoteFromAdmin = demoteFromAdmin;
/**
 * GET /api/admin/users/stats/summary
 * Get user statistics
 */
const getUserStats = async (req, res) => {
    try {
        const result = await (0, db_1.query)(`
            SELECT 
                COUNT(*) as total_users,
                SUM(CASE WHEN is_verified = true THEN 1 ELSE 0 END) as verified_count,
                SUM(CASE WHEN is_verified = false THEN 1 ELSE 0 END) as unverified_count,
                SUM(CASE WHEN user_type = 'super_admin' THEN 1 ELSE 0 END) as admin_count,
                SUM(CASE WHEN device_id IS NOT NULL THEN 1 ELSE 0 END) as users_with_devices
            FROM "user" 
        `);
        const stats = result.rows;
        logger_1.default.info(formatLog('📊', 'User statistics retrieved'));
        return res.status(200).json({
            message: 'User statistics retrieved successfully',
            stats: stats[0] || {
                total_users: 0,
                verified_count: 0,
                unverified_count: 0,
                admin_count: 0,
                users_with_devices: 0
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to get user statistics'));
        return res.status(500).json({
            message: 'Failed to retrieve user statistics',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getUserStats = getUserStats;
/**
 * POST /api/admin/users/:userId/deactivate
 * Deactivate a user account
 */
const deactivateUser = async (req, res) => {
    const { userId } = req.params;
    const adminUserId = Number(req.user?.userId);
    if (!userId || !adminUserId) {
        return res.status(400).json({ message: 'User ID and admin user required' });
    }
    try {
        const result = await (0, db_1.transaction)(async (conn) => {
            const userResult = await conn.query('SELECT * FROM "user" WHERE user_id = $1', [userId]);
            const user = userResult.rows[0];
            if (!user) {
                throw new Error('User not found');
            }
            // Update user to deactivated status
            await conn.query('UPDATE "user" SET is_active = false WHERE user_id = $1', [userId]);
            return user;
        }, 'Failed to deactivate user');
        logger_1.default.info(formatLog('✓', `User ${userId} deactivated by admin ${adminUserId}`));
        return res.status(200).json({
            message: 'User deactivated successfully',
            user: {
                user_id: userId,
                email: result.email,
                name: result.name,
                is_active: false
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to deactivate user'));
        return res.status(500).json({
            message: 'Failed to deactivate user',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.deactivateUser = deactivateUser;
/**
 * POST /api/admin/users/:userId/activate
 * Reactivate a deactivated user account
 */
const activateUser = async (req, res) => {
    const { userId } = req.params;
    const adminUserId = Number(req.user?.userId);
    if (!userId || !adminUserId) {
        return res.status(400).json({ message: 'User ID and admin user required' });
    }
    try {
        const result = await (0, db_1.transaction)(async (conn) => {
            const userResult = await conn.query('SELECT * FROM "user" WHERE user_id = $1', [userId]);
            const user = userResult.rows[0];
            if (!user) {
                throw new Error('User not found');
            }
            // Update user to activated status
            await conn.query('UPDATE "user" SET is_active = true WHERE user_id = $1', [userId]);
            return user;
        }, 'Failed to activate user');
        logger_1.default.info(formatLog('✓', `User ${userId} activated by admin ${adminUserId}`));
        return res.status(200).json({
            message: 'User activated successfully',
            user: {
                user_id: userId,
                email: result.email,
                name: result.name,
                is_active: true
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to activate user'));
        return res.status(500).json({
            message: 'Failed to activate user',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.activateUser = activateUser;
/**
 * POST /api/admin/users/:userId/delete
 * Soft delete a user account (mark for deletion with 30-day grace period)
 */
const deleteUser = async (req, res) => {
    const { userId } = req.params;
    const adminUserId = Number(req.user?.userId);
    if (!userId || !adminUserId) {
        return res.status(400).json({ message: 'User ID and admin user required' });
    }
    try {
        const result = await (0, db_1.transaction)(async (conn) => {
            const userResult = await conn.query('SELECT * FROM "user" WHERE user_id = $1', [userId]);
            const user = userResult.rows[0];
            if (!user) {
                throw new Error('User not found');
            }
            // Prevent deletion of system admin users
            if (user.is_system_admin === true) {
                throw new Error('Cannot delete system admin account');
            }
            // If already deleted, prevent re-deletion
            if (user.deleted_at !== null) {
                throw new Error('User is already deleted');
            }
            // Calculate restore deadline (30 days from now)
            const restoreDeadline = new Date();
            restoreDeadline.setDate(restoreDeadline.getDate() + 30);
            // Soft delete: set deleted_at and restore_by timestamps
            await conn.query('UPDATE "user" SET deleted_at = NOW(), restore_by = $1, deleted_by = $2 WHERE user_id = $3', [restoreDeadline, adminUserId, userId]);
            return { user, restoreDeadline };
        }, 'Failed to delete user');
        logger_1.default.info(formatLog('✓', `User ${userId} deleted by admin ${adminUserId}. Restore deadline: ${result.restoreDeadline}`));
        return res.status(200).json({
            message: 'User account marked for deletion',
            user: {
                user_id: userId,
                email: result.user.email,
                name: result.user.name,
                deleted_at: new Date().toISOString(),
                restore_by: result.restoreDeadline.toISOString(),
                days_until_permanent_deletion: 30
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to delete user'));
        return res.status(500).json({
            message: 'Failed to delete user',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.deleteUser = deleteUser;
/**
 * POST /api/admin/users/:userId/restore
 * Restore a soft-deleted user account (only within 30-day grace period)
 */
const restoreUser = async (req, res) => {
    const { userId } = req.params;
    const adminUserId = Number(req.user?.userId);
    if (!userId || !adminUserId) {
        return res.status(400).json({ message: 'User ID and admin user required' });
    }
    try {
        const result = await (0, db_1.transaction)(async (conn) => {
            const userResult = await conn.query('SELECT * FROM "user" WHERE user_id = $1', [userId]);
            const user = userResult.rows[0];
            if (!user) {
                throw new Error('User not found');
            }
            // Check if user is actually deleted
            if (user.deleted_at === null) {
                throw new Error('User is not deleted');
            }
            // Check if restoration period has expired
            const now = new Date();
            const restoreDeadline = new Date(user.restore_by);
            if (now > restoreDeadline) {
                throw new Error('Restoration period has expired (30 days). Use permanent delete to clean up.');
            }
            // Restore user by clearing deletion flags
            await conn.query('UPDATE "user" SET deleted_at = NULL, restore_by = NULL, deleted_by = NULL WHERE user_id = $1', [userId]);
            return user;
        }, 'Failed to restore user');
        logger_1.default.info(formatLog('✓', `User ${userId} restored by admin ${adminUserId}`));
        return res.status(200).json({
            message: 'User account restored successfully',
            user: {
                user_id: userId,
                email: result.email,
                name: result.name,
                deleted_at: null,
                restore_by: null
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to restore user'));
        return res.status(500).json({
            message: 'Failed to restore user',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.restoreUser = restoreUser;
/**
 * DELETE /api/admin/users/:userId/permanent
 * Permanently delete a user account (hard delete - irreversible!)
 */
const permanentlyDeleteUser = async (req, res) => {
    const { userId } = req.params;
    const adminUserId = Number(req.user?.userId);
    const { confirm } = req.body;
    if (!userId || !adminUserId) {
        return res.status(400).json({ message: 'User ID and admin user required' });
    }
    // Require explicit confirmation
    if (confirm !== true) {
        return res.status(400).json({ message: 'Permanent deletion requires explicit confirmation' });
    }
    try {
        const result = await (0, db_1.transaction)(async (conn) => {
            const userResult = await conn.query('SELECT * FROM "user" WHERE user_id = $1', [userId]);
            const user = userResult.rows[0];
            if (!user) {
                throw new Error('User not found');
            }
            // Only allow deletion of already-deleted (soft deleted) users
            if (user.deleted_at === null) {
                throw new Error('User must be soft-deleted first');
            }
            // Archive user data before deletion (optional but recommended)
            // For now, just delete the user record
            await conn.query('DELETE FROM "user" WHERE user_id = $1', [userId]);
            return user;
        }, 'Failed to permanently delete user');
        logger_1.default.info(formatLog('🔥', `User ${userId} PERMANENTLY DELETED by admin ${adminUserId}`));
        return res.status(200).json({
            message: 'User account permanently deleted',
            deleted_user: {
                user_id: userId,
                email: result.email,
                name: result.name,
                deleted_by_admin: adminUserId
            }
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Failed to permanently delete user'));
        return res.status(500).json({
            message: 'Failed to permanently delete user',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.permanentlyDeleteUser = permanentlyDeleteUser;
exports.default = {
    listUsers: exports.listUsers,
    getUserDetails: exports.getUserDetails,
    verifyUser: exports.verifyUser,
    deactivateUser: exports.deactivateUser,
    activateUser: exports.activateUser,
    deleteUser: exports.deleteUser,
    restoreUser: exports.restoreUser,
    permanentlyDeleteUser: exports.permanentlyDeleteUser,
    promoteToAdmin: exports.promoteToAdmin,
    demoteFromAdmin: exports.demoteFromAdmin,
    getUserStats: exports.getUserStats
};
