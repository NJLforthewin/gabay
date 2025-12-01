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
 */
function blacklistToken(token, secretKey) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            // Decode token to get expiry
            const decoded = jsonwebtoken_1.default.decode(token);
            if (!decoded || !decoded.exp)
                throw new Error('Invalid token');
            const expirySeconds = decoded.exp - Math.floor(Date.now() / 1000);
            if (expirySeconds > 0) {
                yield redisClient_1.default.set(`bl:${token}`, '1', { EX: expirySeconds });
                console.log(`[REDIS BLACKLIST] Token blacklisted with expiry: ${expirySeconds}s`);
            }
        }
        catch (err) {
            console.error('[REDIS BLACKLIST] Error blacklisting token:', err);
            throw err;
        }
    });
}
exports.blacklistToken = blacklistToken;
/**
 * Store a session in Redis with TTL
 * @param key Session key
 * @param value Session value (should be JSON string)
 * @param ttlSeconds Time to live in seconds
 */
function setSession(key, value, ttlSeconds) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            yield redisClient_1.default.set(`sess:${key}`, value, { EX: ttlSeconds });
            console.log(`[REDIS SESSION] Session stored: ${key} (TTL: ${ttlSeconds}s)`);
        }
        catch (err) {
            console.error('[REDIS SESSION] Error storing session:', err);
            throw err;
        }
    });
}
exports.setSession = setSession;
/**
 * Retrieve a session from Redis
 * @param key Session key
 * @returns Session value or null if not found/expired
 */
function getSession(key) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const session = yield redisClient_1.default.get(`sess:${key}`);
            console.log(`[REDIS SESSION] Session retrieved: ${key}`);
            return session;
        }
        catch (err) {
            console.error('[REDIS SESSION] Error retrieving session:', err);
            throw err;
        }
    });
}
exports.getSession = getSession;
/**
 * Cache data in Redis with TTL
 * @param key Cache key
 * @param value Cache value (should be JSON string)
 * @param ttlSeconds Time to live in seconds
 */
function setCache(key, value, ttlSeconds) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            yield redisClient_1.default.set(`cache:${key}`, value, { EX: ttlSeconds });
            console.log(`[REDIS CACHE] Data cached: ${key} (TTL: ${ttlSeconds}s)`);
        }
        catch (err) {
            console.error('[REDIS CACHE] Error caching data:', err);
            throw err;
        }
    });
}
exports.setCache = setCache;
/**
 * Retrieve cached data from Redis
 * @param key Cache key
 * @returns Cached value or null if not found/expired
 */
function getCache(key) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const cached = yield redisClient_1.default.get(`cache:${key}`);
            console.log(`[REDIS CACHE] Cache retrieved: ${key}`);
            return cached;
        }
        catch (err) {
            console.error('[REDIS CACHE] Error retrieving cache:', err);
            throw err;
        }
    });
}
exports.getCache = getCache;
/**
 * Delete a session from Redis
 */
function deleteSession(key) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            yield redisClient_1.default.del(`sess:${key}`);
            console.log(`[REDIS SESSION] Session deleted: ${key}`);
        }
        catch (err) {
            console.error('[REDIS SESSION] Error deleting session:', err);
            throw err;
        }
    });
}
exports.deleteSession = deleteSession;
/**
 * Delete cached data from Redis
 */
function deleteCache(key) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            yield redisClient_1.default.del(`cache:${key}`);
            console.log(`[REDIS CACHE] Cache deleted: ${key}`);
        }
        catch (err) {
            console.error('[REDIS CACHE] Error deleting cache:', err);
            throw err;
        }
    });
}
exports.deleteCache = deleteCache;
