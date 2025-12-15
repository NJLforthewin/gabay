import mysql from 'mysql2/promise';
import { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from 'mysql2/promise';

let pool: Pool | null = null;

export async function initializeDatabase() {
    // Security Check: Fail if credentials are missing
    if (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_PASSWORD) {
        throw new Error('❌ Database credentials missing! Check your .env file or Render Environment Variables.');
    }

    pool = mysql.createPool({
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
    } catch (error) {
        console.error('❌ [admin] Database connection failed:', error);
        throw error;
    }
}

/**
 * General query wrapper
 */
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
 * Transaction wrapper using PoolConnection
 * Automatically handles commit/rollback and connection release
 */
export async function transaction<T>(
    callback: (connection: PoolConnection) => Promise<T>,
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
            console.warn(`⚠️ [admin-transaction] Rollback error:`, rbError instanceof Error ? rbError.message : String(rbError));
        }
        throw new Error(`${errorMessage}: ${rollbackError}`);
    } finally {
        connection.release();
    }
}

// ==========================================
// Helper Functions for Validation
// ==========================================

export async function getDeviceDetails(deviceId: string | number): Promise<any | null> {
    try {
        const [rows] = await query('SELECT * FROM device WHERE device_id = ?', [deviceId]);
        return (rows as any[]).length > 0 ? (rows as any[])[0] : null;
    } catch (error) {
        console.error('[admin-db] Failed to get device details:', error);
        return null;
    }
}

export async function getUserDetails(userId: string | number): Promise<any | null> {
    try {
        const [rows] = await query('SELECT * FROM user WHERE user_id = ?', [userId]);
        return (rows as any[]).length > 0 ? (rows as any[])[0] : null;
    } catch (error) {
        console.error('[admin-db] Failed to get user details:', error);
        return null;
    }
}

export async function getDeviceActiveUsers(deviceId: string | number): Promise<any[]> {
    try {
        const [rows] = await query('SELECT user_id, email, name, is_verified FROM user WHERE device_id = ? AND is_verified = 1', [deviceId]);
        return rows as any[];
    } catch (error) {
        console.error('[admin-db] Failed to get device active users:', error);
        return [];
    }
}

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