import mysql from 'mysql2/promise';
import dbConfig from '../../db/db.config';

let pool: mysql.Pool | null = null;
let isConnected = false;
let connectionAttempts = 0;
const maxRetries = 8;
const retryDelay = 2000; // 2 seconds (faster retry)

// Initialize pool with connection test and retry logic
async function initializePool() {
    connectionAttempts++;
    
    try {
        console.log(`[DB-TS] Connection attempt ${connectionAttempts}/${maxRetries + 1} to ${dbConfig.host}:${dbConfig.port}/${dbConfig.database}...`);
        
        pool = mysql.createPool({
            host: dbConfig.host,
            user: dbConfig.user,
            password: dbConfig.password,
            database: dbConfig.database,
            port: dbConfig.port,
            waitForConnections: true,
            connectionLimit: 20,
            queueLimit: 0,
            enableKeepAlive: true,
            keepAliveInitialDelay: 0
        });

        // Test connection
        console.log('[DB-TS] Testing connection...');
        const connection = await pool.getConnection();
        await connection.ping();
        connection.release();
        
        isConnected = true;
        console.log('[DB-TS] ✓ Successfully connected to database');
        console.log(`[DB-TS] Connected to: ${dbConfig.user}@${dbConfig.host}:${dbConfig.port}/${dbConfig.database}`);
        return true;
    } catch (err: any) {
        console.error('[DB-TS] ✗ Connection failed:', {
            message: err.message,
            code: err.code,
            errno: err.errno,
            address: dbConfig.host,
            port: dbConfig.port
        });
        
        isConnected = false;
        pool = null;
        
        // Retry logic
        if (connectionAttempts < maxRetries + 1) {
            console.warn(`[DB-TS] Retrying in ${retryDelay}ms... (${connectionAttempts}/${maxRetries + 1})`);
            await new Promise(resolve => setTimeout(resolve, retryDelay));
            return initializePool();
        }
        
        // After all retries, graceful degradation
        console.error('[DB-TS] ✗ All connection attempts failed. Running in degraded mode.');
        console.error('[DB-TS] Diagnostics:');
        console.error('  - Check database host is reachable:', dbConfig.host);
        console.error('  - Check database port is open:', dbConfig.port);
        console.error('  - Check credentials are correct');
        console.error('  - Check database exists:', dbConfig.database);
        return false;
    }
}

// Initialize on module load
initializePool().catch(console.error);

export const query = async (sql: string, params?: any[]): Promise<any> => {
    // If database is not connected, return empty result
    if (!isConnected || !pool) {
        console.warn('[DB-TS] Query attempted without database connection:', sql.substring(0, 50));
        return [[], { insertId: null }];
    }

    const connection = await pool.getConnection();
    try {
        const [result, meta]: any = await connection.execute(sql, params);
        
        // mysql2 returns different things based on query type:
        // - SELECT: result is an array of rows, meta is metadata
        // - INSERT/UPDATE/DELETE: result is ResultSetHeader (with insertId), meta is undefined
        
        let rows: any[] = [];
        let insertId: number | null = null;
        
        if (result && typeof result === 'object' && 'insertId' in result) {
            // This is INSERT/UPDATE/DELETE - result is ResultSetHeader
            insertId = result.insertId || null;
            rows = [];
        } else if (Array.isArray(result)) {
            // This is SELECT - result is an array of rows
            rows = result;
            insertId = null;
        }
        
        // Return tuple for destructuring: const [rows] = await query(...)
        return [rows, { insertId }];
    } catch (err: any) {
        if (err.code === 'ETIMEDOUT' || err.code === 'ECONNREFUSED') {
            console.error('[DB-TS] Connection timeout/refused:', err.code);
            isConnected = false;
            // Return empty result instead of throwing
            return [[], { insertId: null }];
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