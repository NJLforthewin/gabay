import mysql from 'mysql2/promise';
import { Pool, Connection } from 'mysql2/promise';

let pool: Pool | null = null;

export async function initializeDatabase() {
    pool = mysql.createPool({
        host: process.env.DB_HOST || '153.92.15.31',
        user: process.env.DB_USER || 'u875409848_sancija',
        password: process.env.DB_PASSWORD || 'F7p|CEkY*bgh',
        database: process.env.DB_NAME || 'u875409848_sancija',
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
    } catch (error) {
        console.error('❌ [admin] Database connection failed:', error);
        throw error;
    }
}

export async function query(sql: string, values?: any[]): Promise<any> {
    if (!pool) throw new Error('Database not initialized. Call initializeDatabase() first.');
    try {
        return await pool.query(sql, values);
    } catch (error) {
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
export async function transaction<T>(
    callback: (connection: Connection) => Promise<T>,
    errorMessage: string = 'Transaction failed'
): Promise<T> {
    if (!pool) throw new Error('Database not initialized');
    
    const connection = await pool.getConnection();
    
    try {
        await connection.beginTransaction();
        console.log(`📍 [admin-transaction] Transaction started`);
        
        const result = await callback(connection);
        
        await connection.commit();
        console.log(`✓ [admin-transaction] Transaction committed`);
        return result;
    } catch (error) {
        const rollbackError = error instanceof Error ? error.message : String(error);
        try {
            await connection.rollback();
            console.error(`⚠️ [admin-transaction] Rolled back due to: ${rollbackError}`);
        } catch (rbError) {
            console.warn(`⚠️ [admin-transaction] Rollback error (connection may be closed):`, rbError instanceof Error ? rbError.message : String(rbError));
        }
        throw new Error(`${errorMessage}: ${rollbackError}`);
    } finally {
        try {
            if (connection) {
                connection.release();
            }
        } catch (releaseError) {
            console.warn('[admin-transaction] Release error:', releaseError instanceof Error ? releaseError.message : String(releaseError));
        }
    }
}

/**
 * Get device details for validation before operations
 */
export async function getDeviceDetails(deviceId: string | number): Promise<any | null> {
    try {
        const [rows] = await query('SELECT * FROM device WHERE device_id = ?', [deviceId]);
        return (rows as any[]).length > 0 ? (rows as any[])[0] : null;
    } catch (error) {
        console.error('[admin-db] Failed to get device details:', error);
        return null;
    }
}

/**
 * Get user details for validation before operations
 */
export async function getUserDetails(userId: string | number): Promise<any | null> {
    try {
        const [rows] = await query('SELECT * FROM user WHERE user_id = ?', [userId]);
        return (rows as any[]).length > 0 ? (rows as any[])[0] : null;
    } catch (error) {
        console.error('[admin-db] Failed to get user details:', error);
        return null;
    }
}

/**
 * Check if device has active verified users
 */
export async function getDeviceActiveUsers(deviceId: string | number): Promise<any[]> {
    try {
        const [rows] = await query('SELECT user_id, email, name, is_verified FROM user WHERE device_id = ? AND is_verified = 1', [deviceId]);
        return rows as any[];
    } catch (error) {
        console.error('[admin-db] Failed to get device active users:', error);
        return [];
    }
}

/**
 * Check if device is already assigned to a different user
 */
export async function isDeviceInUse(deviceId: string | number, excludeUserId?: number): Promise<boolean> {
    try {
        let sql = 'SELECT COUNT(*) as count FROM user WHERE device_id = ? AND is_verified = 1';
        const params: any[] = [deviceId];
        
        if (excludeUserId) {
            sql += ' AND user_id != ?';
            params.push(excludeUserId);
        }
        
        const [rows] = await query(sql, params);
        return (rows as any[])[0]?.count > 0;
    } catch (error) {
        console.error('[admin-db] Failed to check device usage:', error);
        return false;
    }
}

export default pool;

