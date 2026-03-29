#!/usr/bin/env node

/**
 * Clear Redis Cache and Reset Test Users
 * This removes stale registration data and old test users
 */

const redis = require('redis');
const { Pool } = require('pg');
const path = require('path');
const fs = require('fs');

// Load .env.local
const envLocalPath = path.join(__dirname, '.env.local');
if (fs.existsSync(envLocalPath)) {
    require('dotenv').config({ path: envLocalPath });
}

async function cleanup() {
    // Connect to Redis
    const redisClient = redis.createClient({
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        password: process.env.REDIS_PASSWORD || undefined
    });

    // Connect to PostgreSQL
    const pool = new Pool({
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        ssl: { rejectUnauthorized: false }
    });

    try {
        // Connect to Redis
        redisClient.on('error', (err) => {
            if (err.code === 'ECONNREFUSED') {
                console.log('⚠️ Redis not running - skipping Redis cleanup');
            } else {
                throw err;
            }
        });

        redisClient.on('connect', async () => {
            console.log('✅ Connected to Redis');
        });

        console.log('🔧 Connecting to database...');
        await pool.query('SELECT NOW()');
        console.log('✅ Connected to database!');

        // Option 1: Delete test user by email
        console.log('\n🧹 Cleaning up test data...');
        
        // List of test emails to remove
        const testEmails = [
            'johnchristiansancija0@gmail.com',
            'test@test.com',
            'test@example.com'
        ];

        for (const email of testEmails) {
            try {
                const result = await pool.query('DELETE FROM "user" WHERE email = $1', [email]);
                if (result.rowCount > 0) {
                    console.log(`✅ Deleted test user: ${email}`);
                }
            } catch (err) {
                console.log(`⚠️ Could not delete ${email}: ${err.message}`);
            }
        }

        // Clear all Redis keys matching registration pattern
        console.log('\n🧹 Clearing Redis cache...');
        try {
            // For redis-client v4+ we need to connect first
            if (redisClient.isOpen || redisClient.connected) {
                // Find all registration keys
                const keys = await redisClient.keys('registration:*');
                if (keys.length > 0) {
                    await redisClient.del(keys);
                    console.log(`✅ Cleared ${keys.length} registration sessions from Redis`);
                } else {
                    console.log('✅ No registration sessions in Redis');
                }
            }
        } catch (err) {
            if (err.code === 'ECONNREFUSED') {
                console.log('⚠️ Could not connect to Redis - it may not be running');
            } else {
                console.log(`⚠️ Redis error: ${err.message}`);
            }
        }

        console.log('\n✅ Cleanup complete!');
        console.log('\n📝 You can now register fresh with:');
        console.log('   Email: johnchristiansancija0@gmail.com');
        console.log('   Serial: GL001 (or any GL001-GL050)');

    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    } finally {
        await pool.end();
        try {
            if (redisClient.isOpen || redisClient.connected) {
                await redisClient.quit();
            }
        } catch (err) {
            // ignore
        }
    }
}

cleanup();
