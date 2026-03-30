/**
 * Pre-Deployment Migration Script for Admin Backend
 * Runs database migrations ONLY without starting the application
 * Usage: npm run migrate:production
 */

import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import dotenv from 'dotenv';

// Load environment variables
const envFile = process.env.NODE_ENV === 'production' ? '.env.production' : '.env';
dotenv.config({ path: path.resolve(__dirname, `../${envFile}`) });

async function runProductionMigrations() {
    const pool = new Pool({
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT || '6543'),
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    });

    const now = new Date().toLocaleString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    });

    try {
        console.log(`\n${now} [INFO]: 🔐 [migration] Starting production database migration (Admin)...`);
        
        // Test connection
        const client = await pool.connect();
        console.log(`${new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} [INFO]: ✓ Database connection established`);
        client.release();

        // Check if admin users table exists
        const result = await pool.query(`
            SELECT COUNT(*) as table_count 
            FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = 'admin_users'
        `);

        const tableCount = parseInt(result.rows[0].table_count, 10);
        const timestamp = new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

        if (tableCount > 0) {
            console.log(`${timestamp} [INFO]: 📊 Admin database already exists. Skipping schema creation.`);
            return;
        }

        console.log(`${new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} [INFO]: 🚀 Creating admin database schema...`);

        // Create admin_users table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS admin_users (
                id SERIAL PRIMARY KEY,
                username VARCHAR(100) UNIQUE NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                role VARCHAR(50) DEFAULT 'moderator',
                is_active BOOLEAN DEFAULT TRUE,
                last_login TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Create admin_logs table
        await pool.query(`
            CREATE TABLE IF NOT EXISTS admin_logs (
                id SERIAL PRIMARY KEY,
                admin_id INT REFERENCES admin_users(id),
                action VARCHAR(255) NOT NULL,
                target_type VARCHAR(100),
                target_id INT,
                description TEXT,
                old_values JSONB,
                new_values JSONB,
                ip_address VARCHAR(45),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Create admin_devices table (for management)
        await pool.query(`
            CREATE TABLE IF NOT EXISTS admin_devices (
                id SERIAL PRIMARY KEY,
                device_id VARCHAR(50) UNIQUE NOT NULL,
                device_name VARCHAR(200),
                serial_number VARCHAR(100),
                status VARCHAR(50) DEFAULT 'active',
                user_id INT,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        console.log(`${new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} [SUCCESS]: ✓ Admin database schema created successfully`);
        console.log(`${new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} [INFO]: Ready for application deployment!\n`);

    } catch (error) {
        const errorTime = new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
        console.error(`${errorTime} [ERROR]: ❌ Migration failed:`, error);
        process.exit(1);
    } finally {
        await pool.end();
    }
}

// Run migrations
runProductionMigrations().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
});
