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
        const now = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        try {
            console.log(`${now} [INFO]: 🔄 [server]: Connection attempt ${connectionAttempts}/${maxRetries + 1}`);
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
            console.log(`${now} [INFO]: 🧪 [server]: Testing connection...`);
            const connection = yield pool.getConnection();
            yield connection.ping();
            connection.release();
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
            pool = null;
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
        // Return tuple for destructuring: const [rows] = await query(...)
        return [rows, { insertId }];
    }
    catch (err) {
        if (err.code === 'ETIMEDOUT' || err.code === 'ECONNREFUSED') {
            const errorTime = new Date().toLocaleString('en-US', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
            console.error(`${errorTime} [ERROR]: ❌ [server]: Database connection lost`);
            isConnected = false;
            // Return empty result instead of throwing
            return [[], { insertId: null }];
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
