"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isDbConnected = exports.getClient = exports.query = void 0;
const promise_1 = __importDefault(require("mysql2/promise"));
const db_config_1 = __importDefault(require("../../db/db.config"));
let pool = null;
let isConnected = false;
// Initialize pool with connection test
function initializePool() {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            pool = promise_1.default.createPool({
                host: db_config_1.default.host,
                user: db_config_1.default.user,
                password: db_config_1.default.password,
                database: db_config_1.default.database,
                port: db_config_1.default.port,
                waitForConnections: true,
                connectionLimit: 10,
                queueLimit: 0,
                enableKeepAlive: true,
                keepAliveInitialDelay: 0
            });
            // Test connection
            const connection = yield pool.getConnection();
            yield connection.ping();
            connection.release();
            isConnected = true;
            console.log('[DB] Successfully connected to database');
            return true;
        }
        catch (err) {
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
    });
}
// Initialize on module load
initializePool().catch(console.error);
const query = (sql, params) => __awaiter(void 0, void 0, void 0, function* () {
    // If database is not connected, return empty result
    if (!isConnected || !pool) {
        console.warn('[DB] Query attempted without database connection:', sql.substring(0, 50));
        return {
            rows: [],
            insertId: null
        };
    }
    const connection = yield pool.getConnection();
    try {
        const [rows, meta] = yield connection.execute(sql, params);
        return { rows, insertId: (meta === null || meta === void 0 ? void 0 : meta.insertId) || null };
    }
    catch (err) {
        if (err.code === 'ETIMEDOUT' || err.code === 'ECONNREFUSED') {
            console.error('[DB] Connection timeout/refused:', err.code);
            isConnected = false;
            // Return empty result instead of throwing
            return {
                rows: [],
                insertId: null
            };
        }
        throw err;
    }
    finally {
        connection.release();
    }
});
exports.query = query;
const getClient = () => __awaiter(void 0, void 0, void 0, function* () {
    if (!isConnected || !pool) {
        throw new Error('Database is not connected');
    }
    return pool.getConnection();
});
exports.getClient = getClient;
const isDbConnected = () => isConnected;
exports.isDbConnected = isDbConnected;
