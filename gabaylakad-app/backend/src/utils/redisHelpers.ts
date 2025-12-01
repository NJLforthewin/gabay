import redisClient from './redisClient';
import jwt from 'jsonwebtoken';

/**
 * Blacklist a token in Redis
 * Tokens are stored with an expiry equal to their JWT expiration time
 */
export async function blacklistToken(token: string, secretKey: string) {
  try {
    // Decode token to get expiry
    const decoded: any = jwt.decode(token);
    if (!decoded || !decoded.exp) throw new Error('Invalid token');
    const expirySeconds = decoded.exp - Math.floor(Date.now() / 1000);
    if (expirySeconds > 0) {
      await redisClient.set(`bl:${token}`, '1', { EX: expirySeconds });
      console.log(`[REDIS BLACKLIST] Token blacklisted with expiry: ${expirySeconds}s`);
    }
  } catch (err) {
    console.error('[REDIS BLACKLIST] Error blacklisting token:', err);
    throw err;
  }
}

/**
 * Store a session in Redis with TTL
 * @param key Session key
 * @param value Session value (should be JSON string)
 * @param ttlSeconds Time to live in seconds
 */
export async function setSession(key: string, value: string, ttlSeconds: number) {
  try {
    await redisClient.set(`sess:${key}`, value, { EX: ttlSeconds });
    console.log(`[REDIS SESSION] Session stored: ${key} (TTL: ${ttlSeconds}s)`);
  } catch (err) {
    console.error('[REDIS SESSION] Error storing session:', err);
    throw err;
  }
}

/**
 * Retrieve a session from Redis
 * @param key Session key
 * @returns Session value or null if not found/expired
 */
export async function getSession(key: string) {
  try {
    const session = await redisClient.get(`sess:${key}`);
    console.log(`[REDIS SESSION] Session retrieved: ${key}`);
    return session;
  } catch (err) {
    console.error('[REDIS SESSION] Error retrieving session:', err);
    throw err;
  }
}

/**
 * Cache data in Redis with TTL
 * @param key Cache key
 * @param value Cache value (should be JSON string)
 * @param ttlSeconds Time to live in seconds
 */
export async function setCache(key: string, value: string, ttlSeconds: number) {
  try {
    await redisClient.set(`cache:${key}`, value, { EX: ttlSeconds });
    console.log(`[REDIS CACHE] Data cached: ${key} (TTL: ${ttlSeconds}s)`);
  } catch (err) {
    console.error('[REDIS CACHE] Error caching data:', err);
    throw err;
  }
}

/**
 * Retrieve cached data from Redis
 * @param key Cache key
 * @returns Cached value or null if not found/expired
 */
export async function getCache(key: string) {
  try {
    const cached = await redisClient.get(`cache:${key}`);
    console.log(`[REDIS CACHE] Cache retrieved: ${key}`);
    return cached;
  } catch (err) {
    console.error('[REDIS CACHE] Error retrieving cache:', err);
    throw err;
  }
}

/**
 * Delete a session from Redis
 */
export async function deleteSession(key: string) {
  try {
    await redisClient.del(`sess:${key}`);
    console.log(`[REDIS SESSION] Session deleted: ${key}`);
  } catch (err) {
    console.error('[REDIS SESSION] Error deleting session:', err);
    throw err;
  }
}

/**
 * Delete cached data from Redis
 */
export async function deleteCache(key: string) {
  try {
    await redisClient.del(`cache:${key}`);
    console.log(`[REDIS CACHE] Cache deleted: ${key}`);
  } catch (err) {
    console.error('[REDIS CACHE] Error deleting cache:', err);
    throw err;
  }
}
