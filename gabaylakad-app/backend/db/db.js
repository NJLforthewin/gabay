const mysql = require('mysql2');
const config = require('./db.config');

let pool = null;
let isConnected = false;

// Initialize pool with connection test
async function initializePool() {
    try {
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
        const connection = await pool.promise().getConnection();
        await connection.ping();
        connection.release();
        
        isConnected = true;
        console.log('[DB] Successfully connected to database');
        return true;
    } catch (err) {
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
