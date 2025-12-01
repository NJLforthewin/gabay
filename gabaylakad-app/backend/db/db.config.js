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
    console.error('[CRITICAL] Missing database configuration. Environment variables not properly loaded.');
    console.error('Expected .env file at:', path.resolve(__dirname, '../.env'));
    console.error('Configuration status:', {
        DB_HOST: dbConfig.host ? '✓ set' : '✗ MISSING',
        DB_USER: dbConfig.user ? '✓ set' : '✗ MISSING',
        DB_PASSWORD: dbConfig.password ? '✓ set' : '✗ MISSING',
        DB_NAME: dbConfig.database ? '✓ set' : '✗ MISSING',
        DB_PORT: dbConfig.port ? '✓ set' : 'using default (3306)'
    });
    console.error('Available env variables:', Object.keys(process.env).filter(k => k.startsWith('DB_')));
    process.exit(1);
}

console.log('[DB Config] Configuration validated successfully', {
    host: dbConfig.host,
    port: dbConfig.port,
    user: dbConfig.user,
    database: dbConfig.database
});

module.exports = dbConfig;