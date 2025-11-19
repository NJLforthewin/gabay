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
    queueLimit: 0
});

export const query = async (sql: string, params?: any[]) => {
    const [rows, meta]: any = await pool.execute(sql, params);
    return { rows, insertId: meta?.insertId || null };
};

export const getClient = async () => {
    return pool.getConnection();
};