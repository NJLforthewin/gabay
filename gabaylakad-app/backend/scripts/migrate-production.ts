/**
 * Pre-Deployment Migration Script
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
        console.log(`\n${now} [INFO]: 🔐 [migration] Starting production database migration...`);
        
        // Test connection
        const client = await pool.connect();
        console.log(`${new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} [INFO]: ✓ Database connection established`);
        client.release();

        // Check if tables exist
        const result = await pool.query(`
            SELECT COUNT(*) as table_count 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
        `);

        const tableCount = parseInt(result.rows[0].table_count, 10);
        const timestamp = new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

        if (tableCount > 0) {
            console.log(`${timestamp} [INFO]: 📊 Database already has ${tableCount} tables. Validating schema...`);
            
            // Validate schema
            const requiredTables = ['user', 'device', 'location', 'alert', 'battery', 'reflector', 'sensor_data', 'water_detector'];
            const tableResults = await pool.query(`
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_schema = 'public'
            `);

            const existingTables = tableResults.rows.map(row => row.table_name);
            const missingTables = requiredTables.filter(t => !existingTables.includes(t));

            if (missingTables.length > 0) {
                console.log(`${new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} [WARN]: ⚠️ Missing tables: ${missingTables.join(', ')}`);
                console.log(`${new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} [INFO]: Running full schema migration...`);
                
                // Run schema migration
                const schemaPath = path.join(__dirname, '../db/schema.sql');
                const schema = fs.readFileSync(schemaPath, 'utf-8');
                const statements = schema
                    .split(';')
                    .map((stmt) => stmt.trim())
                    .filter((stmt) => stmt.length > 0 && !stmt.startsWith('--'));

                for (const statement of statements) {
                    try {
                        await pool.query(statement);
                    } catch (err: any) {
                        if (err.message.includes('already exists')) {
                            // Table already exists, skip
                            continue;
                        }
                        throw err;
                    }
                }
                console.log(`${new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} [INFO]: ✓ Schema migration completed`);
            } else {
                console.log(`${new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} [INFO]: ✓ All required tables exist`);
            }

            // Run any additional migrations (add-missing-user-columns.sql, etc.)
            const additionalMigrationPath = path.join(__dirname, '../db/add-missing-user-columns.sql');
            if (fs.existsSync(additionalMigrationPath)) {
                console.log(`${new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} [INFO]: Running additional migrations...`);
                const additionalMigration = fs.readFileSync(additionalMigrationPath, 'utf-8');
                const additionalStatements = additionalMigration
                    .split(';')
                    .map((stmt) => stmt.trim())
                    .filter((stmt) => stmt.length > 0 && !stmt.startsWith('--'));

                for (const statement of additionalStatements) {
                    try {
                        await pool.query(statement);
                    } catch (err: any) {
                        if (err.message.includes('already exists') || err.message.includes('column') && err.message.includes('already exists')) {
                            continue;
                        }
                        throw err;
                    }
                }
                console.log(`${new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} [INFO]: ✓ Additional migrations completed`);
            }

            return;
        }

        console.log(`${new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} [INFO]: 🚀 No tables found. Creating schema...`);

        // Read and execute schema
        const schemaPath = path.join(__dirname, '../db/schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf-8');
        const statements = schema
            .split(';')
            .map((stmt) => stmt.trim())
            .filter((stmt) => stmt.length > 0 && !stmt.startsWith('--'));

        for (const statement of statements) {
            await pool.query(statement);
        }

        console.log(`${new Date().toLocaleString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} [SUCCESS]: ✓ Database schema created successfully`);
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
