"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.redisAvailable = exports.redisClient = void 0;
const redis_1 = require("redis");
// Dynamically load Redis URL from environment variables
const redisUrl = process.env.REDIS_URL;
// Flag to track if Redis is enabled and available
let redisClient = null;
exports.redisClient = redisClient;
let redisAvailable = false;
exports.redisAvailable = redisAvailable;
if (redisUrl) {
    // Log only safe initialization info (no credentials exposed in logs)
    const displayUrl = redisUrl.includes('@') ? redisUrl.split('@')[redisUrl.split('@').length - 1] : redisUrl;
    console.log(`[REDIS CLIENT] Initializing with URL: ${displayUrl}`);
    exports.redisClient = redisClient = (0, redis_1.createClient)({
        url: redisUrl,
        socket: {
            reconnectStrategy: (retries) => {
                if (retries > 10) {
                    console.error('[REDIS CLIENT] Max retries exceeded');
                    return new Error('Max Redis retries exceeded');
                }
                return retries * 50;
            },
        },
    });
    redisClient.on('error', (err) => {
        console.error('[REDIS CLIENT] Error:', err.message);
        exports.redisAvailable = redisAvailable = false;
    });
    redisClient.on('connect', () => {
        console.log('[REDIS CLIENT] Successfully connected to Redis/Valkey');
        exports.redisAvailable = redisAvailable = true;
    });
    redisClient.on('ready', () => {
        console.log('[REDIS CLIENT] Redis/Valkey client is ready');
        exports.redisAvailable = redisAvailable = true;
    });
    redisClient.on('reconnecting', () => {
        console.log('[REDIS CLIENT] Attempting to reconnect to Redis/Valkey');
    });
    redisClient.connect().catch((err) => {
        console.error('[REDIS CLIENT] Failed to connect:', err.message);
        console.log('[REDIS CLIENT] Continuing without Redis - app will work with reduced functionality');
        exports.redisAvailable = redisAvailable = false;
    });
}
else {
    console.log('[REDIS CLIENT] REDIS_URL not configured - Redis is disabled');
    exports.redisAvailable = redisAvailable = false;
}
exports.default = redisClient;
