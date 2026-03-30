/**
 * Schema Validation Script for Admin Backend
 * Validates that all required tables and columns exist
 * Usage: npm run migrate:validate
 */

import { Pool } from 'pg';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
const envFile = process.env.NODE_ENV === 'production' ? '.env.production' : '.env';
dotenv.config({ path: path.resolve(__dirname, `../${envFile}`) });

const REQUIRED_TABLES = ['admin_users', 'admin_logs', 'admin_devices'];

const REQUIRED_COLUMNS: { [key: string]: string[] } = {
    'admin_users': ['id', 'username', 'email', 'password_hash', 'role', 'is_active'],
    'admin_logs': ['id', 'admin_id', 'action', 'created_at'],
    'admin_devices': ['id', 'device_id', 'serial_number', 'status'],
};

async function validateSchema() {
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
        console.log(`\n${now} [INFO]: 🔍 [validation] Starting admin schema validation...`);
        
        // Test connection
        const client = await pool.connect();
        console.log(`${now} [INFO]: ✓ Database connection established`);
        client.release();

        let allValid = true;

        // Check all required tables
        console.log(`\n${now} [INFO]: Checking required tables...`);
        for (const tableName of REQUIRED_TABLES) {
            const result = await pool.query(`
                SELECT EXISTS(
                    SELECT 1 FROM information_schema.tables 
                    WHERE table_schema = 'public' AND table_name = $1
                ) as exists
            `, [tableName]);

            if (result.rows[0].exists) {
                console.log(`  ✓ ${tableName}`);

                // Check required columns for this table
                if (REQUIRED_COLUMNS[tableName]) {
                    for (const column of REQUIRED_COLUMNS[tableName]) {
                        const colResult = await pool.query(`
                            SELECT EXISTS(
                                SELECT 1 FROM information_schema.columns 
                                WHERE table_schema = 'public' AND table_name = $1 AND column_name = $2
                            ) as exists
                        `, [tableName, column]);

                        if (colResult.rows[0].exists) {
                            console.log(`    ✓ ${column}`);
                        } else {
                            console.log(`    ❌ ${column} - MISSING!`);
                            allValid = false;
                        }
                    }
                }
            } else {
                console.log(`  ❌ ${tableName} - MISSING!`);
                allValid = false;
            }
        }

        if (allValid) {
            console.log(`\n${now} [SUCCESS]: ✓ All admin schema validations passed!\n`);
            process.exit(0);
        } else {
            console.log(`\n${now} [ERROR]: ❌ Admin schema validation failed! Some tables or columns are missing.\n`);
            process.exit(1);
        }

    } catch (error) {
        const errorTime = new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
        console.error(`${errorTime} [ERROR]: ❌ Validation failed:`, error);
        process.exit(1);
    } finally {
        await pool.end();
    }
}

validateSchema().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
});
