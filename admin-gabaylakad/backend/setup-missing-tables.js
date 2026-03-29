#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: parseInt(process.env.DB_PORT || '5432'),
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
});

async function setupMissingTables() {
    const client = await pool.connect();
    
    try {
        console.log('🔧 Creating missing admin backend tables...\n');
        
        // Read and execute migration script
        const migrationSQL = fs.readFileSync(
            path.join(__dirname, 'db', '03-create-missing-admin-tables.sql'),
            'utf-8'
        );
        
        // Split by semicolon and execute each statement
        const statements = migrationSQL
            .split(';')
            .map(stmt => stmt.trim())
            .filter(stmt => stmt && !stmt.startsWith('--'));
        
        console.log(`⚡ Executing ${statements.length} statements...\n`);
        
        let created = 0;
        let indexed = 0;
        
        for (const statement of statements) {
            try {
                await client.query(statement);
                const tableName = statement.match(/CREATE TABLE IF NOT EXISTS\s+(\w+)/)?.[1];
                const indexName = statement.match(/CREATE INDEX IF NOT EXISTS\s+(\w+)/)?.[1];
                
                if (tableName) {
                    console.log(`  ✓ Created/verified table: ${tableName}`);
                    created++;
                } else if (indexName) {
                    console.log(`  ✓ Created/verified index: ${indexName}`);
                    indexed++;
                }
            } catch (error) {
                console.error(`  ✗ Error: ${error.message.substring(0, 100)}`);
            }
        }
        
        // Verify
        const checkSQL = `
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
            ORDER BY table_name;
        `;
        
        const result = await client.query(checkSQL);
        const tables = result.rows.map(r => r.table_name);
        
        console.log('\n📊 Final Database Tables:');
        tables.forEach(t => console.log(`  ✓ ${t}`));
        
        console.log('\n🎯 Admin Backend Requirements Check:');
        const required = [
            'device',
            'user',
            'activity_log',
            'battery_status',
            'admin_audit_log',
            'device_health',
            'device_alerts',
            'sensor_log',
            'night_reflector_status',
            'location_log',
            'alert'
        ];
        
        let allPresent = true;
        required.forEach(table => {
            if (tables.includes(table)) {
                console.log(`  ✓ ${table}`);
            } else {
                console.log(`  ✗ ${table} (MISSING)`);
                allPresent = false;
            }
        });
        
        console.log('\n✅ Setup complete!');
        if (allPresent) {
            console.log('✨ All required tables are present!');
            console.log('\n🚀 Admin backend is ready to use!');
        } else {
            console.log('\n⚠️  Some tables are still missing');
        }
        
    } catch (error) {
        console.error('❌ Setup failed:', error.message);
        process.exit(1);
    } finally {
        client.release();
        await pool.end();
    }
}

setupMissingTables();
