const path = require('path');

// Determine environment
const NODE_ENV = process.env.NODE_ENV || 'development';
const envFile = NODE_ENV === 'production' ? '.env.production' : '.env.local';

// Load environment-specific .env file
require('dotenv').config({ path: path.resolve(__dirname, `../${envFile}`) });

// Fallback to .env if specific env file doesn't exist
if (!process.env.DB_HOST) {
    require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
}

const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 5432,
    // PostgreSQL/Supabase specific options
    ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 10000,
    max: 20, // connection pool size
    allowExitOnIdle: true,
    environment: NODE_ENV
};

// Validate configuration - FAIL FAST if missing
if (!dbConfig.host || !dbConfig.user || !dbConfig.password || !dbConfig.database) {
    const now = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    console.error(`${now} [ERROR]: ❌ [server]: Missing database configuration`);
    console.error(`Environment: ${NODE_ENV}`);
    console.error(`Expected .env file: ${envFile} at ${path.resolve(__dirname, `../${envFile}`)}`);
    console.error('Configuration status:', {
        DB_HOST: dbConfig.host ? '✓ set' : '✗ MISSING',
        DB_USER: dbConfig.user ? '✓ set' : '✗ MISSING',
        DB_PASSWORD: dbConfig.password ? '✓ set' : '✗ MISSING',
        DB_NAME: dbConfig.database ? '✓ set' : '✗ MISSING',
        DB_PORT: dbConfig.port ? '✓ set' : 'using default (5432)',
        DB_SSL: process.env.DB_SSL ? '✓ set' : 'using default (true for Supabase)'
    });
    process.exit(1);
}

const now = new Date().toLocaleString('en-US', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
});
console.log(`${now} [INFO]: ✓ [${NODE_ENV.toUpperCase()}] Database configuration validated - Connected to: ${dbConfig.host}:${dbConfig.port}/${dbConfig.database}`);

module.exports = dbConfig;