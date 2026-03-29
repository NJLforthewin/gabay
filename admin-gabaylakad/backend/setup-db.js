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

async function setupDatabase() {
    const client = await pool.connect();
    
    try {
        console.log('🔧 Setting up admin backend database schema...\n');
        
        // Check current tables
        const checkTablesSQL = `
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
            ORDER BY table_name;
        `;
        
        const beforeResult = await client.query(checkTablesSQL);
        const existingTablesBefore = beforeResult.rows.map(r => r.table_name);
        
        console.log('📊 Tables BEFORE migration:');
        existingTablesBefore.forEach(t => console.log(`  ✓ ${t}`));
        console.log(`\nTotal: ${existingTablesBefore.length} tables\n`);
        
        // Read and execute migration script
        const migrationSQL = fs.readFileSync(
            path.join(__dirname, 'db', '02-create-missing-tables.sql'),
            'utf-8'
        );
        
        // Split by semicolon and execute each statement
        const statements = migrationSQL
            .split(';')
            .map(stmt => stmt.trim())
            .filter(stmt => stmt && !stmt.startsWith('--'));
        
        console.log('⚡ Executing migration statements...\n');
        
        for (const statement of statements) {
            try {
                await client.query(statement);
                const tableName = statement.match(/CREATE TABLE IF NOT EXISTS\s+(\w+)/)?.[1];
                if (tableName) {
                    console.log(`  ✓ Created/verified: ${tableName}`);
                }
            } catch (error) {
                console.error(`  ✗ Error: ${error.message.substring(0, 100)}`);
            }
        }
        
        // Check final state
        const afterResult = await client.query(checkTablesSQL);
        const existingTablesAfter = afterResult.rows.map(r => r.table_name);
        
        console.log('\n\n📊 Tables AFTER migration:');
        existingTablesAfter.forEach(t => console.log(`  ✓ ${t}`));
        console.log(`\nTotal: ${existingTablesAfter.length} tables\n`);
        
        // Show what was added
        const newTables = existingTablesAfter.filter(t => !existingTablesBefore.includes(t));
        if (newTables.length > 0) {
            console.log('✨ New tables created:');
            newTables.forEach(t => console.log(`  + ${t}`));
        } else {
            console.log('ℹ️  No new tables (all already exist)');
        }
        
        // Verify admin backend requirements
        console.log('\n\n🎯 Admin Backend Requirements:');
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
            if (existingTablesAfter.includes(table)) {
                console.log(`  ✓ ${table}`);
            } else {
                console.log(`  ✗ ${table} (MISSING)`);
                allPresent = false;
            }
        });
        
        console.log('\n✅ Database setup complete!');
        if (allPresent) {
            console.log('✨ All required tables are present!');
        }
        
    } catch (error) {
        console.error('❌ Setup failed:', error.message);
        process.exit(1);
    } finally {
        client.release();
        await pool.end();
    }
}

setupDatabase();
