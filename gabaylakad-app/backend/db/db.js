const mysql = require('mysql2');
const config = require('./db.config');

let pool = null;
let isConnected = false;
let connectionAttempts = 0;
let maxRetries = 3;
let retryDelay = 5000; // 5 seconds

// Initialize pool with connection test and retry logic
async function initializePool() {
    connectionAttempts++;
    
    try {
        console.log(`[DB] Connection attempt ${connectionAttempts}/${maxRetries + 1} to ${config.host}:${config.port}/${config.database}...`);
        
        pool = mysql.createPool({
            host: config.host,
            user: config.user,
            password: config.password,
            database: config.database,
            port: config.port,
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0,
            enableKeepAlive: true,
            keepAliveInitialDelay: 0
        });

        // Test connection
        console.log('[DB] Testing connection...');
        const connection = await pool.promise().getConnection();
        await connection.ping();
        connection.release();
        
        isConnected = true;
        console.log('[DB] ✓ Successfully connected to database');
        console.log(`[DB] Connected to: ${config.user}@${config.host}:${config.port}/${config.database}`);
        return true;
    } catch (err) {
        console.error('[DB] ✗ Connection failed:', {
            message: err.message,
            code: err.code,
            errno: err.errno,
            address: config.host,
            port: config.port
        });
        
        isConnected = false;
        pool = null;
        
        // Retry logic
        if (connectionAttempts < maxRetries + 1) {
            console.warn(`[DB] Retrying in ${retryDelay}ms... (${connectionAttempts}/${maxRetries + 1})`);
            await new Promise(resolve => setTimeout(resolve, retryDelay));
            return initializePool();
        }
        
        // After all retries, graceful degradation
        console.error('[DB] ✗ All connection attempts failed. Running in degraded mode.');
        console.error('[DB] Diagnostics:');
        console.error('  - Check database host is reachable:', config.host);
        console.error('  - Check database port is open:', config.port);
        console.error('  - Check credentials are correct');
        console.error('  - Check database exists:', config.database);
        return false;
    }
}

// Initialize on module load
initializePool().catch(console.error);

module.exports = {
    promise: () => pool?.promise() || {
        getConnection: async () => ({
            execute: async (sql, params) => {
                console.warn('[DB] Query attempted without database connection:', sql.substring(0, 50));
                return [[], { insertId: null }];
            },
            release: () => {}
        })
    },
    isConnected: () => isConnected
};
