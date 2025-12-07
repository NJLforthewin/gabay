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
exports.deleteCache = exports.deleteSession = exports.getCache = exports.setCache = exports.getSession = exports.setSession = exports.blacklistToken = void 0;
const redisClient_1 = __importDefault(require("./redisClient"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
/**
 * Blacklist a token in Redis
 * Tokens are stored with an expiry equal to their JWT expiration time
 * If Redis is unavailable, silently continues (token still expires naturally)
 */
function blacklistToken(token, secretKey) {
    var _a, _b;
    return __awaiter(this, void 0, void 0, function* () {
        try {
            if (!redisClient_1.default)
                return; // Redis not available
            // Decode token to get expiry
            const decoded = jsonwebtoken_1.default.decode(token);
            if (!decoded || !decoded.exp)
                throw new Error('Invalid token');
            const expirySeconds = decoded.exp - Math.floor(Date.now() / 1000);
            if (expirySeconds > 0) {
                yield redisClient_1.default.set(`bl:${token}`, '1', { EX: expirySeconds });
            }
        }
        catch (err) {
            // Silently fail if Redis is unavailable - token will expire naturally
            if (((_a = err.message) === null || _a === void 0 ? void 0 : _a.includes('Redis')) || ((_b = err.message) === null || _b === void 0 ? void 0 : _b.includes('ECONNREFUSED'))) {
                return;
            }
            throw err;
        }
    });
}
exports.blacklistToken = blacklistToken;
/**
 * Store a session in Redis with TTL
 * If Redis is unavailable, silently continues
 */
function setSession(key, value, ttlSeconds) {
    var _a, _b, _c;
    return __awaiter(this, void 0, void 0, function* () {
        try {
            if (!redisClient_1.default) {
                const warnTime = new Date().toLocaleString('en-US', {
                    year: 'numeric', month: '2-digit', day: '2-digit',
                    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
                });
                console.warn(`${warnTime} [WARN]: ⚠️ [server]: Session storage unavailable`);
                return; // Redis not available
            }
            // Add timeout to prevent hanging
            const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Redis setSession timeout')), 5000));
            const result = yield Promise.race([
                redisClient_1.default.set(`sess:${key}`, value, { EX: ttlSeconds }),
                timeoutPromise
            ]);
            const successTime = new Date().toLocaleString('en-US', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
            console.log(`${successTime} [INFO]: ✓ [server]: Session established`);
            return result;
        }
        catch (err) {
            // Log the error for debugging
            const errorTime = new Date().toLocaleString('en-US', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
            console.error(`${errorTime} [ERROR]: ❌ [server]: Session operation failed`);
            // Silently fail if Redis is unavailable - sessions won't be cached but app continues
            if (((_a = err.message) === null || _a === void 0 ? void 0 : _a.includes('Redis')) || ((_b = err.message) === null || _b === void 0 ? void 0 : _b.includes('ECONNREFUSED')) || ((_c = err.message) === null || _c === void 0 ? void 0 : _c.includes('timeout'))) {
                return;
            }
            throw err;
        }
    });
}
exports.setSession = setSession;
/**
 * Retrieve a session from Redis
 * If Redis is unavailable, returns null (allows login to continue)
 */
function getSession(key) {
    var _a, _b, _c;
    return __awaiter(this, void 0, void 0, function* () {
        try {
            if (!redisClient_1.default) {
                const warnTime = new Date().toLocaleString('en-US', {
                    year: 'numeric', month: '2-digit', day: '2-digit',
                    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
                });
                console.warn(`${warnTime} [WARN]: ⚠️ [server]: Session storage unavailable`);
                return null; // Redis not available
            }
            // Add timeout to prevent hanging
            const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Redis getSession timeout')), 5000));
            const session = yield Promise.race([
                redisClient_1.default.get(`sess:${key}`),
                timeoutPromise
            ]);
            const successTime = new Date().toLocaleString('en-US', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
            console.log(`${successTime} [INFO]: ✓ [server]: Session retrieved`);
            return session;
        }
        catch (err) {
            // Log the error for debugging
            const errorTime = new Date().toLocaleString('en-US', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
            console.error(`${errorTime} [ERROR]: ❌ [server]: Session retrieval failed`);
            // Silently fail if Redis is unavailable - return null to allow app to continue
            if (((_a = err.message) === null || _a === void 0 ? void 0 : _a.includes('Redis')) || ((_b = err.message) === null || _b === void 0 ? void 0 : _b.includes('ECONNREFUSED')) || ((_c = err.message) === null || _c === void 0 ? void 0 : _c.includes('timeout'))) {
                return null;
            }
            throw err;
        }
    });
}
exports.getSession = getSession;
/**
 * Cache data in Redis with TTL
 * If Redis is unavailable, silently continues
 */
function setCache(key, value, ttlSeconds) {
    var _a, _b;
    return __awaiter(this, void 0, void 0, function* () {
        try {
            if (!redisClient_1.default)
                return; // Redis not available
            yield redisClient_1.default.set(`cache:${key}`, value, { EX: ttlSeconds });
        }
        catch (err) {
            // Silently fail if Redis is unavailable - data won't be cached but app continues
            if (((_a = err.message) === null || _a === void 0 ? void 0 : _a.includes('Redis')) || ((_b = err.message) === null || _b === void 0 ? void 0 : _b.includes('ECONNREFUSED'))) {
                return;
            }
            throw err;
        }
    });
}
exports.setCache = setCache;
/**
 * Retrieve cached data from Redis
 * If Redis is unavailable, returns null
 */
function getCache(key) {
    var _a, _b;
    return __awaiter(this, void 0, void 0, function* () {
        try {
            if (!redisClient_1.default)
                return null; // Redis not available
            const cached = yield redisClient_1.default.get(`cache:${key}`);
            return cached;
        }
        catch (err) {
            // Silently fail if Redis is unavailable
            if (((_a = err.message) === null || _a === void 0 ? void 0 : _a.includes('Redis')) || ((_b = err.message) === null || _b === void 0 ? void 0 : _b.includes('ECONNREFUSED'))) {
                return null;
            }
            throw err;
        }
    });
}
exports.getCache = getCache;
/**
 * Delete a session from Redis
 * If Redis is unavailable, silently continues
 */
function deleteSession(key) {
    var _a, _b;
    return __awaiter(this, void 0, void 0, function* () {
        try {
            if (!redisClient_1.default)
                return; // Redis not available
            yield redisClient_1.default.del(`sess:${key}`);
        }
        catch (err) {
            // Silently fail if Redis is unavailable
            if (((_a = err.message) === null || _a === void 0 ? void 0 : _a.includes('Redis')) || ((_b = err.message) === null || _b === void 0 ? void 0 : _b.includes('ECONNREFUSED'))) {
                return;
            }
            throw err;
        }
    });
}
exports.deleteSession = deleteSession;
/**
 * Delete cached data from Redis
 * If Redis is unavailable, silently continues
 */
function deleteCache(key) {
    var _a, _b;
    return __awaiter(this, void 0, void 0, function* () {
        try {
            if (!redisClient_1.default)
                return; // Redis not available
            yield redisClient_1.default.del(`cache:${key}`);
        }
        catch (err) {
            // Silently fail if Redis is unavailable
            if (((_a = err.message) === null || _a === void 0 ? void 0 : _a.includes('Redis')) || ((_b = err.message) === null || _b === void 0 ? void 0 : _b.includes('ECONNREFUSED'))) {
                return;
            }
            throw err;
        }
    });
}
exports.deleteCache = deleteCache;
