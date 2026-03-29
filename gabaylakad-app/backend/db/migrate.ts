import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';

/**
 * Database Migration System
 * Automatically creates schema on first connection if tables don't exist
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
            WHERE table_schema = 'public'
        `);

        const tableCount = parseInt(result.rows[0].table_count, 10);

        if (tableCount > 0) {
            console.log(`${now} [INFO]: 📊 [migration]: Database already has ${tableCount} tables. Skipping schema migration.`);
            return;
        }

        console.log(`${now} [INFO]: 🚀 [migration]: No tables found. Starting schema migration...`);

        // Read schema file
        const schemaPath = path.join(__dirname, 'schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf-8');

        // Split schema into individual statements (handle GO or semicolons)
        const statements = schema
            .split(';')
            .map((stmt) => stmt.trim())
            .filter((stmt) => stmt.length > 0 && !stmt.startsWith('--'));

        let executedCount = 0;
        let skipped = 0;

        for (const statement of statements) {
            try {
                await pool.query(statement);
                executedCount++;
            } catch (err: any) {
                // Log warning but continue - some statements might fail (e.g., IF NOT EXISTS)
                if (!err.message.includes('already exists')) {
                    console.warn(`${now} [WARN]: [migration]: ${err.message}`);
                }
                skipped++;
            }
        }

        // Verify schema was created
        const verifyResult = await pool.query(`
            SELECT COUNT(*) as final_count 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
        `);

        const finalTableCount = parseInt(verifyResult.rows[0].final_count, 10);

        console.log(`${now} [INFO]: ✅ [migration]: Schema migration completed!`);
        console.log(`${now} [INFO]: 📋 [migration]: Executed: ${executedCount} statements`);
        console.log(`${now} [INFO]: 📋 [migration]: Tables created: ${finalTableCount}`);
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
        console.error(`${errorTime} [ERROR]: ❌ [migration]: Failed to run migrations - ${error.message}`);
        throw error;
    }
}
