require('dotenv').config();

const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306
};

// Validate configuration
if (!dbConfig.host || !dbConfig.user || !dbConfig.password || !dbConfig.database) {
    console.warn('[DB Config] Warning: Missing database configuration', {
        host: !!dbConfig.host,
        user: !!dbConfig.user,
        password: !!dbConfig.password,
        database: !!dbConfig.database
    });
}

module.exports = dbConfig;