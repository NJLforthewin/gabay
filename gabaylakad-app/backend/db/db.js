const { Pool } = require('pg');
const config = require('./db.config');

let pool = null;
let isConnected = false;
let connectionAttempts = 0;
let maxRetries = 3;
let retryDelay = 5000; // 5 seconds

// Initialize pool with connection test and retry logic
async function initializePool() {
    connectionAttempts++;
    const now = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    
    try {
        console.log(`${now} [INFO]: 🔄 [server]: Connection attempt ${connectionAttempts}/${maxRetries + 1}`);
        
        // Create PostgreSQL pool
        pool = new Pool({
            host: config.host,
            user: config.user,
            password: config.password,
            database: config.database,
            port: config.port,
            ssl: config.ssl,
            connectionTimeoutMillis: config.connectionTimeoutMillis,
            idleTimeoutMillis: config.idleTimeoutMillis,
            max: config.max,
            allowExitOnIdle: config.allowExitOnIdle
        });

        // Test connection
        console.log(`${now} [INFO]: 🧪 [server]: Testing connection...`);
        const client = await pool.connect();
        const result = await client.query('SELECT NOW()');
        client.release();
        
        isConnected = true;
        console.log(`${now} [INFO]: ✓ [server]: Successfully connected to database`);
        return true;
    } catch (err) {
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

// Export query helper for PostgreSQL
async function query(sql, params = []) {
    if (!pool) {
        throw new Error('Database connection not initialized');
    }
    try {
        const result = await pool.query(sql, params);
        return result;
    } catch (err) {
        console.error('❌ [DB] Query error:', err);
        throw err;
    }
}

module.exports = {
    pool: () => pool,
    query,
    isConnected: () => isConnected,
    // For compatibility with existing code expecting promise() interface
    promise: () => ({
        getConnection: async () => {
            if (!pool) throw new Error('Database connection not initialized');
            const client = await pool.connect();
            return {
                execute: async (sql, params) => {
                    const result = await client.query(sql, params);
                    return [result.rows, result];
                },
                query: async (sql, params) => {
                    return client.query(sql, params);
                },
                release: () => client.release(),
                beginTransaction: () => client.query('BEGIN'),
                commit: () => client.query('COMMIT'),
                rollback: () => client.query('ROLLBACK')
            };
        }
    })
};
