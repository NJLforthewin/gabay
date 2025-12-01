import mysql from 'mysql2/promise';
import dbConfig from '../../db/db.config';

const pool = mysql.createPool({
    host: dbConfig.host,
    user: dbConfig.user,
    password: dbConfig.password,
    database: dbConfig.database,
    port: dbConfig.port,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    connectionTimeoutMillis: 30000,
    idleTimeoutMillis: 60000,
    connectionAttemptTimeoutMillis: 10000
} as any);

export const query = async (sql: string, params?: any[]) => {
    const connection = await pool.getConnection();
    try {
        const [rows, meta]: any = await connection.execute(sql, params);
        return { rows, insertId: meta?.insertId || null };
    } catch (err: any) {
        if (err.code === 'ETIMEDOUT' || err.code === 'ECONNREFUSED') {
            throw new Error(`Database connection error: ${err.code}. Server may be unreachable.`);
        }
        throw err;
    } finally {
        connection.release();
    }
};

export const getClient = async () => {
    return pool.getConnection();
};