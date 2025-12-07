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
    const now = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    
    try {
        console.log(`${now} [INFO]: 🔄 [server]: Connection attempt ${connectionAttempts}/${maxRetries + 1}`);
        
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
        console.log(`${now} [INFO]: 🧪 [server]: Testing connection...`);
        const connection = await pool.getConnection();
        await connection.ping();
        connection.release();
        
        isConnected = true;
        console.log(`${now} [INFO]: ✓ [server]: Successfully connected to database`);
        return true;
    } catch (err: any) {
        const errorTime = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.error(`${errorTime} [ERROR]: ❌ [server]: Connection failed - ${err.code || err.message}`);
        
        isConnected = false;
        pool = null;
        
        // Retry logic
        if (connectionAttempts < maxRetries + 1) {
            const retryTime = new Date().toLocaleString('en-US', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
            console.warn(`${retryTime} [WARN]: ⏳ [server]: Retrying (${connectionAttempts}/${maxRetries + 1})`);
            await new Promise(resolve => setTimeout(resolve, retryDelay));
            return initializePool();
        }
        
        // After all retries, graceful degradation
        const failTime = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.error(`${failTime} [ERROR]: ❌ [server]: All connection attempts failed. Running in degraded mode.`);
        return false;
    }
}

// Initialize on module load
initializePool().catch(console.error);

export const query = async (sql: string, params?: any[]): Promise<any> => {
    // If database is not connected, return empty result
    if (!isConnected || !pool) {
        const warnTime = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.warn(`${warnTime} [WARN]: ⚠️ [server]: Database connection unavailable`);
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
            const errorTime = new Date().toLocaleString('en-US', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
            console.error(`${errorTime} [ERROR]: ❌ [server]: Database connection lost`);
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