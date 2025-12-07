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
    const now = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    
    try {
        console.log(`${now} [INFO]: 🔄 [server]: Connection attempt ${connectionAttempts}/${maxRetries + 1}`);
        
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
        console.log(`${now} [INFO]: 🧪 [server]: Testing connection...`);
        const connection = await pool.promise().getConnection();
        await connection.ping();
        connection.release();
        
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
