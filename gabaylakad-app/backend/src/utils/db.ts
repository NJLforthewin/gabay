import mysql from 'mysql2/promise';
import dbConfig from '../../db/db.config';

let pool: mysql.Pool | null = null;
let isConnected = false;

// Initialize pool with connection test
async function initializePool() {
    try {
        pool = mysql.createPool({
            host: dbConfig.host,
            user: dbConfig.user,
            password: dbConfig.password,
            database: dbConfig.database,
            port: dbConfig.port,
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0,
            enableKeepAlive: true,
            keepAliveInitialDelay: 0
        });

        // Test connection
        const connection = await pool.getConnection();
        await connection.ping();
        connection.release();
        
        isConnected = true;
        console.log('[DB] Successfully connected to database');
        return true;
    } catch (err: any) {
        console.error('[DB] Connection failed:', {
            message: err.message,
            code: err.code,
            errno: err.errno
        });
        
        isConnected = false;
        pool = null;
        
        // Graceful degradation - allow app to start without database
        console.warn('[DB] Running in degraded mode without database connectivity');
        return false;
    }
}

// Initialize on module load
initializePool().catch(console.error);

export const query = async (sql: string, params?: any[]) => {
    // If database is not connected, return empty result
    if (!isConnected || !pool) {
        console.warn('[DB] Query attempted without database connection:', sql.substring(0, 50));
        return { 
            rows: [], 
            insertId: null 
        };
    }

    const connection = await pool.getConnection();
    try {
        const [rows, meta]: any = await connection.execute(sql, params);
        return { rows, insertId: meta?.insertId || null };
    } catch (err: any) {
        if (err.code === 'ETIMEDOUT' || err.code === 'ECONNREFUSED') {
            console.error('[DB] Connection timeout/refused:', err.code);
            isConnected = false;
            // Return empty result instead of throwing
            return { 
                rows: [], 
                insertId: null 
            };
        }
        throw err;
    } finally {
        connection.release();
    }
};

export const getClient = async () => {
    if (!isConnected || !pool) {
        throw new Error('Database is not connected');
    }
    return pool.getConnection();
};

export const isDbConnected = () => isConnected;