import redisClient from './redisClient';
import jwt from 'jsonwebtoken';

/**
 * Blacklist a token in Redis
 * Tokens are stored with an expiry equal to their JWT expiration time
 * If Redis is unavailable, silently continues (token still expires naturally)
 */
export async function blacklistToken(token: string, secretKey: string) {
  try {
    if (!redisClient) return; // Redis not available
    // Decode token to get expiry
    const decoded: any = jwt.decode(token);
    if (!decoded || !decoded.exp) throw new Error('Invalid token');
    const expirySeconds = decoded.exp - Math.floor(Date.now() / 1000);
    if (expirySeconds > 0) {
      await redisClient.set(`bl:${token}`, '1', { EX: expirySeconds });
    }
  } catch (err: any) {
    // Silently fail if Redis is unavailable - token will expire naturally
    if (err.message?.includes('Redis') || err.message?.includes('ECONNREFUSED')) {
      return;
    }
    throw err;
  }
}

/**
 * Store a session in Redis with TTL
 * If Redis is unavailable, silently continues
 */
export async function setSession(key: string, value: string, ttlSeconds: number) {
  try {
    if (!redisClient) {
      const warnTime = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
      });
      console.warn(`${warnTime} [WARN]: ⚠️ [server]: Session storage unavailable`);
      return; // Redis not available
    }
    
    // Add timeout to prevent hanging
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Redis setSession timeout')), 5000)
    );
    
    const result = await Promise.race([
      redisClient.set(`sess:${key}`, value, { EX: ttlSeconds }),
      timeoutPromise
    ]);
    
    const successTime = new Date().toLocaleString('en-US', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    console.log(`${successTime} [INFO]: ✓ [server]: Session established`);
    return result;
  } catch (err: any) {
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

/**
 * Retrieve a session from Redis
 * If Redis is unavailable, returns null (allows login to continue)
 */
export async function getSession(key: string) {
  try {
    if (!redisClient) {
      const warnTime = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
      });
      console.warn(`${warnTime} [WARN]: ⚠️ [server]: Session storage unavailable`);
      return null; // Redis not available
    }
    
    // Add timeout to prevent hanging
    const timeoutPromise = new Promise<null>((_, reject) => 
      setTimeout(() => reject(new Error('Redis getSession timeout')), 5000)
    );
    
    const session = await Promise.race([
      redisClient.get(`sess:${key}`),
      timeoutPromise
    ]);
    
    const successTime = new Date().toLocaleString('en-US', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    console.log(`${successTime} [INFO]: ✓ [server]: Session retrieved`);
    return session as string | null;
  } catch (err: any) {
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

/**
 * Cache data in Redis with TTL
 * If Redis is unavailable, silently continues
 */
export async function setCache(key: string, value: string, ttlSeconds: number) {
  try {
    if (!redisClient) return; // Redis not available
    await redisClient.set(`cache:${key}`, value, { EX: ttlSeconds });
  } catch (err: any) {
    // Silently fail if Redis is unavailable - data won't be cached but app continues
    if (err.message?.includes('Redis') || err.message?.includes('ECONNREFUSED')) {
      return;
    }
    throw err;
  }
}

/**
 * Retrieve cached data from Redis
 * If Redis is unavailable, returns null
 */
export async function getCache(key: string) {
  try {
    if (!redisClient) return null; // Redis not available
    const cached = await redisClient.get(`cache:${key}`);
    return cached;
  } catch (err: any) {
    // Silently fail if Redis is unavailable
    if (err.message?.includes('Redis') || err.message?.includes('ECONNREFUSED')) {
      return null;
    }
    throw err;
  }
}

/**
 * Delete a session from Redis
 * If Redis is unavailable, silently continues
 */
export async function deleteSession(key: string) {
  try {
    if (!redisClient) return; // Redis not available
    await redisClient.del(`sess:${key}`);
  } catch (err: any) {
    // Silently fail if Redis is unavailable
    if (err.message?.includes('Redis') || err.message?.includes('ECONNREFUSED')) {
      return;
    }
    throw err;
  }
}

/**
 * Delete cached data from Redis
 * If Redis is unavailable, silently continues
 */
export async function deleteCache(key: string) {
  try {
    if (!redisClient) return; // Redis not available
    await redisClient.del(`cache:${key}`);
  } catch (err: any) {
    // Silently fail if Redis is unavailable
    if (err.message?.includes('Redis') || err.message?.includes('ECONNREFUSED')) {
      return;
    }
    throw err;
  }
}
