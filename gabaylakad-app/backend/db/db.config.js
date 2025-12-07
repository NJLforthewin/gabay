const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
    connectTimeout: 10000,
    connectionLimit: 20,
    waitForConnectionsMillis: 10000
};

// Validate configuration - FAIL FAST if missing
if (!dbConfig.host || !dbConfig.user || !dbConfig.password || !dbConfig.database) {
    const now = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    console.error(`${now} [ERROR]: ❌ [server]: Missing database configuration`);
    console.error('Expected .env file at:', path.resolve(__dirname, '../.env'));
    console.error('Configuration status:', {
        DB_HOST: dbConfig.host ? '✓ set' : '✗ MISSING',
        DB_USER: dbConfig.user ? '✓ set' : '✗ MISSING',
        DB_PASSWORD: dbConfig.password ? '✓ set' : '✗ MISSING',
        DB_NAME: dbConfig.database ? '✓ set' : '✗ MISSING',
        DB_PORT: dbConfig.port ? '✓ set' : 'using default (3306)'
    });
    process.exit(1);
}

const now = new Date().toLocaleString('en-US', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
});
console.log(`${now} [INFO]: ✓ [server]: Configuration validated successfully`);

module.exports = dbConfig;