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
const pg_1 = require("pg");
const dotenv_1 = __importDefault(require("dotenv"));
const logger_1 = __importDefault(require("./logger"));
dotenv_1.default.config();
let pool = null;
let isConnected = false;
async function initializeDatabase() {
    // Security Check: Fail if credentials are missing
    if (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_PASSWORD) {
        throw new Error('❌ Database credentials missing! Check your .env file or Render Environment Variables.');
    }
    try {
        pool = new pg_1.Pool({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: parseInt(process.env.DB_PORT || '5432'),
            ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
            connectionTimeoutMillis: 10000,
            idleTimeoutMillis: 30000,
            max: 20
        });
        // Test connection
        const client = await pool.connect();
        await client.query('SELECT NOW()');
        client.release();
        isConnected = true;
        logger_1.default.info('✓ [admin] PostgreSQL database pool initialized successfully');
    }
    catch (error) {
        isConnected = false;
        logger_1.default.error('❌ [admin] Database connection failed:', error);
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
        logger_1.default.error('❌ [admin] Query error:', error);
        throw error;
    }
}
/**
 * Transaction wrapper using PoolClient
 * Automatically handles commit/rollback and connection release
 */
async function transaction(callback, errorMessage = 'Transaction failed') {
    if (!pool)
        throw new Error('Database not initialized');
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        logger_1.default.info(`📍 [admin-transaction] Transaction started`);
        const result = await callback(client);
        await client.query('COMMIT');
        logger_1.default.info(`✓ [admin-transaction] Transaction committed`);
        return result;
    }
    catch (error) {
        const rollbackError = error instanceof Error ? error.message : String(error);
        try {
            await client.query('ROLLBACK');
            logger_1.default.error(`⚠️ [admin-transaction] Rolled back due to: ${rollbackError}`);
        }
        catch (rbError) {
            console.warn(`⚠️ [admin-transaction] Rollback error:`, rbError instanceof Error ? rbError.message : String(rbError));
        }
        throw new Error(`${errorMessage}: ${rollbackError}`);
    }
    finally {
        client.release();
    }
}
// ==========================================
// Helper Functions for Validation
// ==========================================
async function getDeviceDetails(deviceId) {
    try {
        const result = await query('SELECT * FROM device WHERE device_id = $1', [deviceId]);
        return result.rows.length > 0 ? result.rows[0] : null;
    }
    catch (error) {
        logger_1.default.error('[admin-db] Failed to get device details:', error);
        return null;
    }
}
async function getUserDetails(userId) {
    try {
        const result = await query('SELECT * FROM "user" WHERE user_id = $1', [userId]);
        return result.rows.length > 0 ? result.rows[0] : null;
    }
    catch (error) {
        logger_1.default.error('[admin-db] Failed to get user details:', error);
        return null;
    }
}
async function getDeviceActiveUsers(deviceId) {
    try {
        const result = await query('SELECT user_id, email, name, is_verified FROM "user" WHERE device_id = $1 AND is_verified = true', [deviceId]);
        return result.rows;
    }
    catch (error) {
        logger_1.default.error('[admin-db] Failed to get device active users:', error);
        return [];
    }
}
async function isDeviceInUse(deviceId, excludeUserId) {
    try {
        let sql = 'SELECT COUNT(*) as count FROM "user" WHERE device_id = $1 AND is_verified = true';
        const params = [deviceId];
        if (excludeUserId) {
            sql += ' AND user_id != $2';
            params.push(excludeUserId);
        }
        const result = await query(sql, params);
        return result.rows[0]?.count > 0;
    }
    catch (error) {
        logger_1.default.error('[admin-db] Failed to check device usage:', error);
        return false;
    }
}
exports.default = pool;
