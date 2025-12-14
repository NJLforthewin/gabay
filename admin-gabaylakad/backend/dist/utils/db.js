"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initializeDatabase = initializeDatabase;
exports.query = query;
exports.transaction = transaction;
exports.getDeviceDetails = getDeviceDetails;
exports.getUserDetails = getUserDetails;
exports.getDeviceActiveUsers = getDeviceActiveUsers;
exports.isDeviceInUse = isDeviceInUse;
const promise_1 = __importDefault(require("mysql2/promise"));
let pool = null;
async function initializeDatabase() {
    pool = promise_1.default.createPool({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'test',
        port: parseInt(process.env.DB_PORT || '3306'),
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        ssl: { rejectUnauthorized: false }
    });
    try {
        const connection = await pool.getConnection();
        console.log('✓ [admin] Database pool initialized');
        connection.release();
    }
    catch (error) {
        console.error('❌ [admin] Database connection failed:', error);
        throw error;
    }
}
async function query(sql, values) {
    if (!pool)
        throw new Error('Database not initialized. Call initializeDatabase() first.');
    try {
        return await pool.query(sql, values);
    }
    catch (error) {
        console.error('❌ [admin] Query error:', error);
        throw error;
    }
}
/**
 * Transaction wrapper for safe multi-step admin operations
 * Automatically rolls back on error, commits on success
 *
 * Example:
 * await transaction(async (conn) => {
 *   const user = await conn.query('SELECT * FROM user WHERE user_id = ?', [userId]);
 *   if (!user[0].length) throw new Error('User not found');
 *   await conn.query('UPDATE user SET is_verified = 1 WHERE user_id = ?', [userId]);
 * }, 'Failed to verify user');
 */
async function transaction(callback, errorMessage = 'Transaction failed') {
    if (!pool)
        throw new Error('Database not initialized');
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        console.log(`📍 [admin-transaction] Transaction started`);
        const result = await callback(connection);
        await connection.commit();
        console.log(`✓ [admin-transaction] Transaction committed`);
        return result;
    }
    catch (error) {
        const rollbackError = error instanceof Error ? error.message : String(error);
        try {
            await connection.rollback();
            console.error(`⚠️ [admin-transaction] Rolled back due to: ${rollbackError}`);
        }
        catch (rbError) {
            console.warn(`⚠️ [admin-transaction] Rollback error (connection may be closed):`, rbError instanceof Error ? rbError.message : String(rbError));
        }
        throw new Error(`${errorMessage}: ${rollbackError}`);
    }
    finally {
        try {
            if (connection) {
                connection.release();
            }
        }
        catch (releaseError) {
            console.warn('[admin-transaction] Release error:', releaseError instanceof Error ? releaseError.message : String(releaseError));
        }
    }
}
/**
 * Get device details for validation before operations
 */
async function getDeviceDetails(deviceId) {
    try {
        const [rows] = await query('SELECT * FROM device WHERE device_id = ?', [deviceId]);
        return rows.length > 0 ? rows[0] : null;
    }
    catch (error) {
        console.error('[admin-db] Failed to get device details:', error);
        return null;
    }
}
/**
 * Get user details for validation before operations
 */
async function getUserDetails(userId) {
    try {
        const [rows] = await query('SELECT * FROM user WHERE user_id = ?', [userId]);
        return rows.length > 0 ? rows[0] : null;
    }
    catch (error) {
        console.error('[admin-db] Failed to get user details:', error);
        return null;
    }
}
/**
 * Check if device has active verified users
 */
async function getDeviceActiveUsers(deviceId) {
    try {
        const [rows] = await query('SELECT user_id, email, name, is_verified FROM user WHERE device_id = ? AND is_verified = 1', [deviceId]);
        return rows;
    }
    catch (error) {
        console.error('[admin-db] Failed to get device active users:', error);
        return [];
    }
}
/**
 * Check if device is already assigned to a different user
 */
async function isDeviceInUse(deviceId, excludeUserId) {
    try {
        let sql = 'SELECT COUNT(*) as count FROM user WHERE device_id = ? AND is_verified = 1';
        const params = [deviceId];
        if (excludeUserId) {
            sql += ' AND user_id != ?';
            params.push(excludeUserId);
        }
        const [rows] = await query(sql, params);
        return rows[0]?.count > 0;
    }
    catch (error) {
        console.error('[admin-db] Failed to check device usage:', error);
        return false;
    }
}
exports.default = pool;
