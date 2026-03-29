import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';

/**
 * Database Migration System
 * Directly executes schema.sql file on first connection if tables don't exist
 */

export async function runMigrations(pool: Pool): Promise<void> {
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
        // Check if tables already exist
        const result = await pool.query(`
            SELECT COUNT(*) as table_count 
            FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
        `);

        const tableCount = parseInt(result.rows[0].table_count, 10);

        if (tableCount > 0) {
            console.log(`${now} [INFO]: 📊 [migration]: Database already has ${tableCount} tables. Skipping schema migration.`);
            return;
        }

        console.log(`${now} [INFO]: 🚀 [migration]: No tables found. Starting direct schema migration...`);

        // Read schema file
        const schemaPath = path.join(__dirname, '../../db/schema.sql');
        
        if (!fs.existsSync(schemaPath)) {
            throw new Error(`Schema file not found at: ${schemaPath}`);
        }

        const schema = fs.readFileSync(schemaPath, 'utf-8');

        // Execute entire schema file directly (let PostgreSQL handle parsing)
        console.log(`${now} [INFO]: 📄 [migration]: Executing schema.sql directly...`);
        await pool.query(schema);

        // Verify schema was created
        const verifyResult = await pool.query(`
            SELECT COUNT(*) as final_count 
            FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
        `);

        const finalTableCount = parseInt(verifyResult.rows[0].final_count, 10);

        const viewResult = await pool.query(`
            SELECT COUNT(*) as view_count 
            FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_type = 'VIEW'
        `);

        const viewCount = parseInt(viewResult.rows[0].view_count, 10);

        console.log(`${now} [INFO]: ✅ [migration]: Schema migration completed!`);
        console.log(`${now} [INFO]: 📊 [migration]: Tables created: ${finalTableCount}`);
        console.log(`${now} [INFO]: 📊 [migration]: Views created: ${viewCount}`);
    } catch (error: any) {
        const errorTime = new Date().toLocaleString('en-US', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        });
        console.error(`${errorTime} [ERROR]: ❌ [migration]: Failed to run migrations`);
        console.error(`${errorTime} [ERROR]: ❌ [migration]: ${error.message}`);
        throw error;
    }
}
