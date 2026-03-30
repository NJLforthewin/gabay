"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const pg_1 = require("pg");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const pool = new pg_1.Pool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: parseInt(process.env.DB_PORT || '5432'),
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
});
async function checkTables() {
    try {
        console.log('🔍 Checking database connection...\n');
        // Get all tables
        const tablesResult = await pool.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
            ORDER BY table_name;
        `);
        console.log('📊 Existing Tables:');
        console.log('==================');
        const existingTables = tablesResult.rows.map(r => r.table_name);
        existingTables.forEach(table => console.log(`  ✓ ${table}`));
        console.log('\n\n📋 Required Tables for Admin Backend:');
        console.log('=====================================');
        const requiredTables = [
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
        const missingTables = [];
        requiredTables.forEach(table => {
            if (existingTables.includes(table)) {
                console.log(`  ✓ ${table}`);
            }
            else {
                console.log(`  ✗ ${table} (MISSING)`);
                missingTables.push(table);
            }
        });
        // Check table structures for existing tables
        console.log('\n\n🏗️  Table Structures:');
        console.log('====================');
        for (const table of existingTables) {
            const columnsResult = await pool.query(`
                SELECT column_name, data_type, is_nullable
                FROM information_schema.columns
                WHERE table_name = $1
                ORDER BY ordinal_position;
            `, [table]);
            console.log(`\n${table}:`);
            columnsResult.rows.forEach((col) => {
                const nullable = col.is_nullable === 'YES' ? 'NULL' : 'NOT NULL';
                console.log(`  - ${col.column_name}: ${col.data_type} (${nullable})`);
            });
        }
        console.log('\n\n🎯 Summary:');
        console.log('===========');
        console.log(`Total tables: ${existingTables.length}`);
        console.log(`Missing tables: ${missingTables.length}`);
        if (missingTables.length > 0) {
            console.log(`\nMissing: ${missingTables.join(', ')}`);
        }
    }
    catch (error) {
        console.error('❌ Error:', error.message);
    }
    finally {
        await pool.end();
    }
}
checkTables();
