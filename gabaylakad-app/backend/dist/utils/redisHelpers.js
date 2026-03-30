"use strict";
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
async function blacklistToken(token, secretKey) {
    try {
        if (!redisClient_1.default)
            return; // Redis not available
        // Decode token to get expiry
        const decoded = jsonwebtoken_1.default.decode(token);
        if (!decoded || !decoded.exp)
            throw new Error('Invalid token');
        const expirySeconds = decoded.exp - Math.floor(Date.now() / 1000);
        if (expirySeconds > 0) {
            await redisClient_1.default.set(`bl:${token}`, '1', { EX: expirySeconds });
        }
    }
    catch (err) {
        // Silently fail if Redis is unavailable - token will expire naturally
        if (err.message?.includes('Redis') || err.message?.includes('ECONNREFUSED')) {
            return;
        }
        throw err;
    }
}
exports.blacklistToken = blacklistToken;
/**
 * Store a session in Redis with TTL
 * If Redis is unavailable, silently continues
 */
async function setSession(key, value, ttlSeconds) {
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
        const result = await Promise.race([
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
        if (err.message?.includes('Redis') || err.message?.includes('ECONNREFUSED') || err.message?.includes('timeout')) {
            return;
        }
        throw err;
    }
}
exports.setSession = setSession;
/**
 * Retrieve a session from Redis
 * If Redis is unavailable, returns null (allows login to continue)
 */
async function getSession(key) {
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
        const session = await Promise.race([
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
        if (err.message?.includes('Redis') || err.message?.includes('ECONNREFUSED') || err.message?.includes('timeout')) {
            return null;
        }
        throw err;
    }
}
exports.getSession = getSession;
/**
 * Cache data in Redis with TTL
 * If Redis is unavailable, silently continues
 */
async function setCache(key, value, ttlSeconds) {
    try {
        if (!redisClient_1.default)
            return; // Redis not available
        await redisClient_1.default.set(`cache:${key}`, value, { EX: ttlSeconds });
    }
    catch (err) {
        // Silently fail if Redis is unavailable - data won't be cached but app continues
        if (err.message?.includes('Redis') || err.message?.includes('ECONNREFUSED')) {
            return;
        }
        throw err;
    }
}
exports.setCache = setCache;
/**
 * Retrieve cached data from Redis
 * If Redis is unavailable, returns null
 */
async function getCache(key) {
    try {
        if (!redisClient_1.default)
            return null; // Redis not available
        const cached = await redisClient_1.default.get(`cache:${key}`);
        return cached;
    }
    catch (err) {
        // Silently fail if Redis is unavailable
        if (err.message?.includes('Redis') || err.message?.includes('ECONNREFUSED')) {
            return null;
        }
        throw err;
    }
}
exports.getCache = getCache;
/**
 * Delete a session from Redis
 * If Redis is unavailable, silently continues
 */
async function deleteSession(key) {
    try {
        if (!redisClient_1.default)
            return; // Redis not available
        await redisClient_1.default.del(`sess:${key}`);
    }
    catch (err) {
        // Silently fail if Redis is unavailable
        if (err.message?.includes('Redis') || err.message?.includes('ECONNREFUSED')) {
            return;
        }
        throw err;
    }
}
exports.deleteSession = deleteSession;
/**
 * Delete cached data from Redis
 * If Redis is unavailable, silently continues
 */
async function deleteCache(key) {
    try {
        if (!redisClient_1.default)
            return; // Redis not available
        await redisClient_1.default.del(`cache:${key}`);
    }
    catch (err) {
        // Silently fail if Redis is unavailable
        if (err.message?.includes('Redis') || err.message?.includes('ECONNREFUSED')) {
            return;
        }
        throw err;
    }
}
exports.deleteCache = deleteCache;
