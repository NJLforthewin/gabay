"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const redis_1 = require("redis");
// Dynamically load Redis URL from environment variables
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
// Log only safe initialization info (no credentials exposed in logs)
const displayUrl = redisUrl.includes('@') ? redisUrl.split('@')[redisUrl.split('@').length - 1] : redisUrl;
console.log(`[REDIS CLIENT] Initializing with URL: ${displayUrl}`);
const redisClient = (0, redis_1.createClient)({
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
});
redisClient.on('connect', () => {
    console.log('[REDIS CLIENT] Successfully connected to Redis/Valkey');
});
redisClient.on('ready', () => {
    console.log('[REDIS CLIENT] Redis/Valkey client is ready');
});
redisClient.on('reconnecting', () => {
    console.log('[REDIS CLIENT] Attempting to reconnect to Redis/Valkey');
});
redisClient.connect().catch((err) => {
    console.error('[REDIS CLIENT] Failed to connect:', err);
});
exports.default = redisClient;
