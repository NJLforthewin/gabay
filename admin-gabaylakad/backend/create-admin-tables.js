#!/usr/bin/env node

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

async function createMissingTables() {
    const client = await pool.connect();
    
    try {
        console.log('🔧 Creating missing admin backend tables...\n');
        
        // 1. Create Admin Audit Log Table
        console.log('📝 Creating admin_audit_log table...');
        try {
            await client.query(`
                CREATE TABLE admin_audit_log (
                    audit_id SERIAL PRIMARY KEY,
                    admin_user_id INTEGER,
                    action VARCHAR(100),
                    target_type VARCHAR(50),
                    target_id INTEGER,
                    target_details JSONB,
                    impact_summary TEXT,
                    affected_records INTEGER,
                    warnings TEXT[],
                    success BOOLEAN DEFAULT TRUE,
                    error_message TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (admin_user_id) REFERENCES "user"(user_id) ON DELETE SET NULL
                );
            `);
            console.log('  ✓ admin_audit_log created');
        } catch (e) {
            if (e.message.includes('already exists')) {
                console.log('  ℹ️  admin_audit_log already exists');
            } else {
                console.error('  ✗ Error:', e.message);
            }
        }
        
        // Create indexes for admin_audit_log
        try {
            await client.query(`CREATE INDEX IF NOT EXISTS idx_admin_audit_user_id ON admin_audit_log(admin_user_id);`);
            await client.query(`CREATE INDEX IF NOT EXISTS idx_admin_audit_action ON admin_audit_log(action);`);
            await client.query(`CREATE INDEX IF NOT EXISTS idx_admin_audit_timestamp ON admin_audit_log(timestamp);`);
            console.log('  ✓ admin_audit_log indexes created');
        } catch (e) {
            console.error('  ✗ Index error:', e.message);
        }
        
        // 2. Create Device Health Table
        console.log('\n📝 Creating device_health table...');
        try {
            await client.query(`
                CREATE TABLE device_health (
                    device_health_id SERIAL PRIMARY KEY,
                    device_id INTEGER NOT NULL,
                    battery_level DECIMAL(5, 2),
                    signal_strength DECIMAL(5, 2),
                    last_sync TIMESTAMP,
                    status VARCHAR(50),
                    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (device_id) REFERENCES device(device_id) ON DELETE CASCADE
                );
            `);
            console.log('  ✓ device_health created');
        } catch (e) {
            if (e.message.includes('already exists')) {
                console.log('  ℹ️  device_health already exists');
            } else {
                console.error('  ✗ Error:', e.message);
            }
        }
        
        // Create indexes for device_health
        try {
            await client.query(`CREATE INDEX IF NOT EXISTS idx_device_health_device_id ON device_health(device_id);`);
            await client.query(`CREATE INDEX IF NOT EXISTS idx_device_health_timestamp ON device_health(timestamp);`);
            console.log('  ✓ device_health indexes created');
        } catch (e) {
            console.error('  ✗ Index error:', e.message);
        }
        
        // 3. Create Device Alerts Table
        console.log('\n📝 Creating device_alerts table...');
        try {
            await client.query(`
                CREATE TABLE device_alerts (
                    alert_id SERIAL PRIMARY KEY,
                    device_id INTEGER NOT NULL,
                    alert_type VARCHAR(100),
                    alert_description TEXT,
                    severity VARCHAR(20),
                    is_acknowledged BOOLEAN DEFAULT FALSE,
                    acknowledged_by INTEGER,
                    acknowledged_at TIMESTAMP,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (device_id) REFERENCES device(device_id) ON DELETE CASCADE,
                    FOREIGN KEY (acknowledged_by) REFERENCES "user"(user_id) ON DELETE SET NULL
                );
            `);
            console.log('  ✓ device_alerts created');
        } catch (e) {
            if (e.message.includes('already exists')) {
                console.log('  ℹ️  device_alerts already exists');
            } else {
                console.error('  ✗ Error:', e.message);
            }
        }
        
        // Create indexes for device_alerts
        try {
            await client.query(`CREATE INDEX IF NOT EXISTS idx_device_alerts_device_id ON device_alerts(device_id);`);
            await client.query(`CREATE INDEX IF NOT EXISTS idx_device_alerts_created_at ON device_alerts(created_at);`);
            await client.query(`CREATE INDEX IF NOT EXISTS idx_device_alerts_acknowledged ON device_alerts(is_acknowledged);`);
            console.log('  ✓ device_alerts indexes created');
        } catch (e) {
            console.error('  ✗ Index error:', e.message);
        }
        
        // Verify all tables
        console.log('\n📊 Verifying all required tables...\n');
        const checkSQL = `
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
            ORDER BY table_name;
        `;
        
        const result = await client.query(checkSQL);
        const tables = result.rows.map(r => r.table_name);
        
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
            console.log('\n🚀 Admin backend database is ready!\n');
        }
        
    } catch (error) {
        console.error('❌ Setup failed:', error.message);
        process.exit(1);
    } finally {
        client.release();
        await pool.end();
    }
}

createMissingTables();
