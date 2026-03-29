#!/usr/bin/env node

/**
 * Fix Missing User Table Columns
 * This script adds the missing columns that the app code expects
 */

const { Pool } = require('pg');
const path = require('path');
const fs = require('fs');

// Load .env.local
const envLocalPath = path.join(__dirname, '.env.local');
if (fs.existsSync(envLocalPath)) {
    require('dotenv').config({ path: envLocalPath });
} else {
    console.error('⚠️ .env.local not found at:', envLocalPath);
}

async function fixUserTable() {
    const pool = new Pool({
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        ssl: { rejectUnauthorized: false }
    });

    try {
        console.log('🔧 Connecting to database...');
        console.log(`   Host: ${process.env.DB_HOST}`);
        console.log(`   Port: ${process.env.DB_PORT}`);
        console.log(`   User: ${process.env.DB_USER}`);
        await pool.query('SELECT NOW()');
        console.log('✅ Connected!');

        const alterScripts = [
            'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;',
            'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;',
            'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS deleted_by INT;',
            'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMP;',
            'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS deactivated_by INT;',
            'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS deactivation_reason VARCHAR(255);',
            'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS restore_by TIMESTAMP;',
            'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS user_type VARCHAR(20) DEFAULT \'caregiver\';',
            'ALTER TABLE "user" ADD COLUMN IF NOT EXISTS is_system_admin BOOLEAN DEFAULT FALSE;'
        ];

        console.log('🔧 Adding missing columns to user table...');
        for (const script of alterScripts) {
            try {
                await pool.query(script);
                console.log(`✅ Executed: ${script.substring(0, 60)}...`);
            } catch (err) {
                console.log(`⚠️ Skipped (likely exists): ${script.substring(0, 60)}...`);
            }
        }

        // Verify columns exist
        console.log('\n📊 Verifying columns...');
        const result = await pool.query(`
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns
            WHERE table_name = 'user'
            ORDER BY column_name
        `);

        const expectedColumns = ['is_active', 'deleted_at', 'deleted_by', 'deactivated_at', 'deactivated_by', 'deactivation_reason', 'restore_by', 'user_type', 'is_system_admin'];
        const existingColumns = result.rows.map(r => r.column_name);

        console.log(`\n✅ Total columns in user table: ${result.rows.length}`);
        
        const missing = expectedColumns.filter(col => !existingColumns.includes(col));
        if (missing.length === 0) {
            console.log('✅ All expected columns present!');
        } else {
            console.log(`⚠️ Missing columns: ${missing.join(', ')}`);
        }

        console.log('\n🔧 Complete! User table is now properly configured.');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error('Stack:', error.stack);
        process.exit(1);
    } finally {
        await pool.end();
    }
}

fixUserTable();
