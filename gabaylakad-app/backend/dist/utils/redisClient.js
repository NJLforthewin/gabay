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
    const now = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    console.log(`${now} [INFO]: 🔴 [server]: Redis client initializing`);
    exports.redisClient = redisClient = (0, redis_1.createClient)({
        url: redisUrl,
        socket: {
            reconnectStrategy: (retries) => {
                if (retries > 10) {
                    const errorTime = new Date().toLocaleString('en-US', {
                        year: 'numeric', month: '2-digit', day: '2-digit',
                        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
                    });
                    console.error(`${errorTime} [ERROR]: ❌ [server]: Max retries exceeded`);
                    return new Error('Max Redis retries exceeded');
                }
                return retries * 50;
            },
        },
    });
    redisClient.on('error', (err) => {
        const errorTime = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.error(`${errorTime} [ERROR]: ❌ [server]: Connection error`);
        exports.redisAvailable = redisAvailable = false;
    });
    redisClient.on('connect', () => {
        const connectTime = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.log(`${connectTime} [INFO]: ✓ [server]: Successfully connected to Redis/Valkey`);
        exports.redisAvailable = redisAvailable = true;
    });
    redisClient.on('ready', () => {
        const readyTime = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.log(`${readyTime} [INFO]: ✓ [server]: Redis/Valkey client is ready`);
        exports.redisAvailable = redisAvailable = true;
    });
    redisClient.on('reconnecting', () => {
        const reconnectTime = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.log(`${reconnectTime} [WARN]: 🔄 [server]: Attempting to reconnect to Redis/Valkey`);
    });
    redisClient.connect().catch((err) => {
        const failTime = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.error(`${failTime} [ERROR]: ❌ [server]: Failed to connect to Redis - continuing without caching`);
        console.log(`${failTime} [INFO]: ⚠️ [server]: Continuing without Redis - app will work with reduced functionality`);
        exports.redisAvailable = redisAvailable = false;
    });
}
else {
    const noRedisTime = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    console.log(`${noRedisTime} [INFO]: ⚠️ [server]: Redis not configured - caching disabled`);
    exports.redisAvailable = redisAvailable = false;
}
exports.default = redisClient;
