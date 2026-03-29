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
const pg_1 = require("pg");
const db_config_1 = __importDefault(require("../../db/db.config"));
const migrate_1 = require("./migrate");
let pool = null;
let isConnected = false;
let connectionAttempts = 0;
const maxRetries = 8;
const retryDelay = 2000; // 2 seconds (faster retry)
// Initialize pool with connection test and retry logic
function initializePool() {
    return __awaiter(this, void 0, void 0, function* () {
        connectionAttempts++;
        const now = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        try {
            console.log(`${now} [INFO]: 🔄 [server]: Connection attempt ${connectionAttempts}/${maxRetries + 1}`);
            pool = new pg_1.Pool({
                host: db_config_1.default.host,
                user: db_config_1.default.user,
                password: db_config_1.default.password,
                database: db_config_1.default.database,
                port: db_config_1.default.port,
                ssl: db_config_1.default.ssl,
                connectionTimeoutMillis: db_config_1.default.connectionTimeoutMillis,
                idleTimeoutMillis: db_config_1.default.idleTimeoutMillis,
                max: db_config_1.default.max,
                allowExitOnIdle: db_config_1.default.allowExitOnIdle
            });
            // Test connection
            console.log(`${now} [INFO]: 🧪 [server]: Testing connection...`);
            const client = yield pool.connect();
            yield client.query('SELECT NOW()');
            client.release();
            // Run database migrations
            yield (0, migrate_1.runMigrations)(pool);
            isConnected = true;
            console.log(`${now} [INFO]: ✓ [server]: Successfully connected to database`);
            return true;
        }
        catch (err) {
            const errorTime = new Date().toLocaleString('en-US', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
            console.error(`${errorTime} [ERROR]: ❌ [server]: Connection failed - ${err.code || err.message}`);
            isConnected = false;
            if (pool) {
                yield pool.end().catch(() => { });
                pool = null;
            }
            // Retry logic
            if (connectionAttempts < maxRetries + 1) {
                const retryTime = new Date().toLocaleString('en-US', {
                    year: 'numeric', month: '2-digit', day: '2-digit',
                    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
                });
                console.warn(`${retryTime} [WARN]: ⏳ [server]: Retrying (${connectionAttempts}/${maxRetries + 1})`);
                yield new Promise(resolve => setTimeout(resolve, retryDelay));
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
    });
}
// Initialize on module load
initializePool().catch(console.error);
const query = (sql, params) => __awaiter(void 0, void 0, void 0, function* () {
    // If database is not connected, return empty result
    if (!isConnected || !pool) {
        const warnTime = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.warn(`${warnTime} [WARN]: ⚠️ [server]: Database connection unavailable`);
        return [[], { insertId: null }];
    }
    const client = yield pool.connect();
    try {
        const result = yield client.query(sql, params);
        // PostgreSQL returns results differently than MySQL:
        // - result.rows: array of rows
        // - result.rowCount: number of affected rows
        // - result.oid: OID of inserted row (if available)
        let rows = result.rows || [];
        let insertId = null;
        // For INSERT queries, try to get the ID from the returned rows
        // (usually only works if you use RETURNING id syntax)
        if (rows.length > 0 && rows[0].id) {
            insertId = rows[0].id;
        }
        // Return tuple for destructuring compatibility: const [rows] = await query(...)
        return [rows, { insertId, rowCount: result.rowCount }];
    }
    catch (err) {
        if (err.code === 'ETIMEDOUT' || err.code === 'ECONNREFUSED' || err.code === '401' || err.code === '42P01') {
            const errorTime = new Date().toLocaleString('en-US', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
            console.error(`${errorTime} [ERROR]: ❌ [server]: Database connection lost or query failed`);
            isConnected = false;
            // Return empty result instead of throwing
            return [[], { insertId: null, error: err.message }];
        }
        throw err;
    }
    finally {
        client.release();
    }
});
exports.query = query;
const getClient = () => __awaiter(void 0, void 0, void 0, function* () {
    if (!isConnected || !pool) {
        throw new Error('Database is not connected');
    }
    return pool.connect();
});
exports.getClient = getClient;
const isDbConnected = () => isConnected;
exports.isDbConnected = isDbConnected;
