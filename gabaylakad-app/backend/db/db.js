const mysql = require('mysql2');
const config = require('./db.config');

const pool = mysql.createPool({
    host: config.host,
    user: config.user,
    password: config.password,
    database: config.database,
    port: config.port,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelayMs: 0,
    connectTimeout: 30000,
    acquireTimeout: 30000,
    idleTimeout: 60000,
    waitForConnectionsMillis: 10000
});

module.exports = pool.promise();
