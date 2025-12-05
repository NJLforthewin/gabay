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
let connectionAttempts = 0;
const maxRetries = 8;
const retryDelay = 2000; // 2 seconds (faster retry)
// Initialize pool with connection test and retry logic
function initializePool() {
    return __awaiter(this, void 0, void 0, function* () {
        connectionAttempts++;
        try {
            console.log(`[DB-TS] Connection attempt ${connectionAttempts}/${maxRetries + 1} to ${db_config_1.default.host}:${db_config_1.default.port}/${db_config_1.default.database}...`);
            pool = promise_1.default.createPool({
                host: db_config_1.default.host,
                user: db_config_1.default.user,
                password: db_config_1.default.password,
                database: db_config_1.default.database,
                port: db_config_1.default.port,
                waitForConnections: true,
                connectionLimit: 20,
                queueLimit: 0,
                enableKeepAlive: true,
                keepAliveInitialDelay: 0
            });
            // Test connection
            console.log('[DB-TS] Testing connection...');
            const connection = yield pool.getConnection();
            yield connection.ping();
            connection.release();
            isConnected = true;
            console.log('[DB-TS] ✓ Successfully connected to database');
            console.log(`[DB-TS] Connected to: ${db_config_1.default.user}@${db_config_1.default.host}:${db_config_1.default.port}/${db_config_1.default.database}`);
            return true;
        }
        catch (err) {
            console.error('[DB-TS] ✗ Connection failed:', {
                message: err.message,
                code: err.code,
                errno: err.errno,
                address: db_config_1.default.host,
                port: db_config_1.default.port
            });
            isConnected = false;
            pool = null;
            // Retry logic
            if (connectionAttempts < maxRetries + 1) {
                console.warn(`[DB-TS] Retrying in ${retryDelay}ms... (${connectionAttempts}/${maxRetries + 1})`);
                yield new Promise(resolve => setTimeout(resolve, retryDelay));
                return initializePool();
            }
            // After all retries, graceful degradation
            console.error('[DB-TS] ✗ All connection attempts failed. Running in degraded mode.');
            console.error('[DB-TS] Diagnostics:');
            console.error('  - Check database host is reachable:', db_config_1.default.host);
            console.error('  - Check database port is open:', db_config_1.default.port);
            console.error('  - Check credentials are correct');
            console.error('  - Check database exists:', db_config_1.default.database);
            return false;
        }
    });
}
// Initialize on module load
initializePool().catch(console.error);
const query = (sql, params) => __awaiter(void 0, void 0, void 0, function* () {
    // If database is not connected, return empty result
    if (!isConnected || !pool) {
        console.warn('[DB-TS] Query attempted without database connection:', sql.substring(0, 50));
        return {
            rows: [],
            insertId: null
        };
    }
    const connection = yield pool.getConnection();
    try {
        const [result, meta] = yield connection.execute(sql, params);
        // mysql2 returns different things based on query type:
        // - SELECT: result is an array of rows, meta is metadata
        // - INSERT/UPDATE/DELETE: result is ResultSetHeader (with insertId), meta is undefined
        let rows = [];
        let insertId = null;
        if (result && typeof result === 'object' && 'insertId' in result) {
            // This is INSERT/UPDATE/DELETE - result is ResultSetHeader
            insertId = result.insertId || null;
            rows = [];
        }
        else if (Array.isArray(result)) {
            // This is SELECT - result is an array of rows
            rows = result;
            insertId = null;
        }
        return { rows, insertId };
    }
    catch (err) {
        if (err.code === 'ETIMEDOUT' || err.code === 'ECONNREFUSED') {
            console.error('[DB-TS] Connection timeout/refused:', err.code);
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
