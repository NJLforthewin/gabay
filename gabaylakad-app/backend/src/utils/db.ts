import { Pool, PoolClient, QueryResult } from 'pg';
import dbConfig from '../../db/db.config';
import { runMigrations } from './migrate';

let pool: Pool | null = null;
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
        
        pool = new Pool({
            host: dbConfig.host,
            user: dbConfig.user,
            password: dbConfig.password,
            database: dbConfig.database,
            port: dbConfig.port,
            ssl: dbConfig.ssl,
            connectionTimeoutMillis: dbConfig.connectionTimeoutMillis,
            idleTimeoutMillis: dbConfig.idleTimeoutMillis,
            max: dbConfig.max,
            allowExitOnIdle: dbConfig.allowExitOnIdle
        });

        // Test connection
        console.log(`${now} [INFO]: 🧪 [server]: Testing connection...`);
        const client = await pool.connect();
        await client.query('SELECT NOW()');
        client.release();
        
        // Run database migrations
        await runMigrations(pool);
        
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
        if (pool) {
            await pool.end().catch(() => {});
            pool = null;
        }
        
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

    const client = await pool.connect();
    try {
        const result: QueryResult = await client.query(sql, params);
        
        // PostgreSQL returns results differently than MySQL:
        // - result.rows: array of rows
        // - result.rowCount: number of affected rows
        // - result.oid: OID of inserted row (if available)
        
        let rows: any[] = result.rows || [];
        let insertId: number | null = null;
        
        // For INSERT queries, try to get the ID from the returned rows
        // (usually only works if you use RETURNING id syntax)
        if (rows.length > 0 && rows[0].id) {
            insertId = rows[0].id;
        }
        
        // Return tuple for destructuring compatibility: const [rows] = await query(...)
        return [rows, { insertId, rowCount: result.rowCount }];
    } catch (err: any) {
        if (err.code === 'ETIMEDOUT' || err.code === 'ECONNREFUSED' || err.code === '401' || err.code === '42P01') {
            const errorTime = new Date().toLocaleString('en-US', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
            console.error(`${errorTime} [ERROR]: ❌ [server]: Database connection lost or query failed`);
            isConnected = false;
            // Return empty result instead of throwing
            return [[], { insertId: null, error: err.message }];
        }
        throw err;
    } finally {
        client.release();
    }
};

export const getClient = async () => {
    if (!isConnected || !pool) {
        throw new Error('Database is not connected');
    }
    return pool.connect();
};

export const isDbConnected = () => isConnected;