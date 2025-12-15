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
    // Security Check: Fail if credentials are missing
    if (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_PASSWORD) {
        throw new Error('❌ Database credentials missing! Check your .env file or Render Environment Variables.');
    }
    pool = promise_1.default.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        port: parseInt(process.env.DB_PORT || '3306'),
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        // Required for many remote database connections (like Hostinger -> Render)
        ssl: { rejectUnauthorized: false }
    });
    try {
        const connection = await pool.getConnection();
        console.log('✓ [admin] Database pool initialized successfully');
        connection.release();
    }
    catch (error) {
        console.error('❌ [admin] Database connection failed:', error);
        throw error;
    }
}
/**
 * General query wrapper
 */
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
 * Transaction wrapper using PoolConnection
 * Automatically handles commit/rollback and connection release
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
            console.warn(`⚠️ [admin-transaction] Rollback error:`, rbError instanceof Error ? rbError.message : String(rbError));
        }
        throw new Error(`${errorMessage}: ${rollbackError}`);
    }
    finally {
        connection.release();
    }
}
// ==========================================
// Helper Functions for Validation
// ==========================================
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
