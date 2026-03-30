import { Pool, PoolClient, QueryResult } from 'pg';
import dotenv from 'dotenv';
import logger from './logger';

dotenv.config();

let pool: Pool | null = null;
let isConnected = false;

export async function initializeDatabase() {
    // Security Check: Fail if credentials are missing
    if (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_PASSWORD) {
        throw new Error('❌ Database credentials missing! Check your .env file or Render Environment Variables.');
    }

    try {
        pool = new Pool({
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
        logger.info('✓ [admin] PostgreSQL database pool initialized successfully');
    } catch (error) {
        isConnected = false;
        logger.error('❌ [admin] Database connection failed:', error);
        throw error;
    }
}

/**
 * General query wrapper
 */
export async function query(sql: string, values?: any[]): Promise<QueryResult> {
    if (!pool) throw new Error('Database not initialized. Call initializeDatabase() first.');
    try {
        return await pool.query(sql, values);
    } catch (error) {
        logger.error('❌ [admin] Query error:', error);
        throw error;
    }
}

/**
 * Transaction wrapper using PoolClient
 * Automatically handles commit/rollback and connection release
 */
export async function transaction<T>(
    callback: (client: PoolClient) => Promise<T>,
    errorMessage: string = 'Transaction failed'
): Promise<T> {
    if (!pool) throw new Error('Database not initialized');
    
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        logger.info(`📍 [admin-transaction] Transaction started`);
        
        const result = await callback(client);
        
        await client.query('COMMIT');
        logger.info(`✓ [admin-transaction] Transaction committed`);
        return result;
    } catch (error) {
        const rollbackError = error instanceof Error ? error.message : String(error);
        try {
            await client.query('ROLLBACK');
            logger.error(`⚠️ [admin-transaction] Rolled back due to: ${rollbackError}`);
        } catch (rbError) {
            console.warn(`⚠️ [admin-transaction] Rollback error:`, rbError instanceof Error ? rbError.message : String(rbError));
        }
        throw new Error(`${errorMessage}: ${rollbackError}`);
    } finally {
        client.release();
    }
}

// ==========================================
// Helper Functions for Validation
// ==========================================

export async function getDeviceDetails(deviceId: string | number): Promise<any | null> {
    try {
        const result = await query('SELECT * FROM device WHERE device_id = $1', [deviceId]);
        return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
        logger.error('[admin-db] Failed to get device details:', error);
        return null;
    }
}

export async function getUserDetails(userId: string | number): Promise<any | null> {
    try {
        const result = await query('SELECT * FROM "user" WHERE user_id = $1', [userId]);
        return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
        logger.error('[admin-db] Failed to get user details:', error);
        return null;
    }
}

export async function getDeviceActiveUsers(deviceId: string | number): Promise<any[]> {
    try {
        const result = await query('SELECT user_id, email, name, is_verified FROM "user" WHERE device_id = $1 AND is_verified = true', [deviceId]);
        return result.rows;
    } catch (error) {
        logger.error('[admin-db] Failed to get device active users:', error);
        return [];
    }
}

export async function isDeviceInUse(deviceId: string | number, excludeUserId?: number): Promise<boolean> {
    try {
        let sql = 'SELECT COUNT(*) as count FROM "user" WHERE device_id = $1 AND is_verified = true';
        const params: any[] = [deviceId];
        
        if (excludeUserId) {
            sql += ' AND user_id != $2';
            params.push(excludeUserId);
        }
        
        const result = await query(sql, params);
        return result.rows[0]?.count > 0;
    } catch (error) {
        logger.error('[admin-db] Failed to check device usage:', error);
        return false;
    }
}

export default pool;