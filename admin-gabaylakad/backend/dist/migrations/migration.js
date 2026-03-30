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
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 30000,
    max: 20
});
async function runMigrations() {
    const results = [];
    try {
        console.log('🔧 Admin Backend Database Migration');
        console.log('=====================================\n');
        // Test connection
        console.log('📡 Testing database connection...');
        const testResult = await pool.query('SELECT NOW()');
        console.log('✓ Connected to Supabase PostgreSQL\n');
        const migrations = [
            {
                name: 'admin_audit_log',
                sql: `
                    CREATE TABLE IF NOT EXISTS admin_audit_log (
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
                        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    );
                    CREATE INDEX IF NOT EXISTS idx_admin_audit_user_id ON admin_audit_log(admin_user_id);
                    CREATE INDEX IF NOT EXISTS idx_admin_audit_action ON admin_audit_log(action);
                    CREATE INDEX IF NOT EXISTS idx_admin_audit_timestamp ON admin_audit_log(timestamp);
                `
            },
            {
                name: 'device_health',
                sql: `
                    CREATE TABLE IF NOT EXISTS device_health (
                        device_health_id SERIAL PRIMARY KEY,
                        device_id INTEGER NOT NULL REFERENCES device(device_id) ON DELETE CASCADE,
                        battery_level DECIMAL(5, 2),
                        signal_strength DECIMAL(5, 2),
                        last_sync TIMESTAMP,
                        status VARCHAR(50),
                        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    );
                    CREATE INDEX IF NOT EXISTS idx_device_health_device_id ON device_health(device_id);
                    CREATE INDEX IF NOT EXISTS idx_device_health_timestamp ON device_health(timestamp);
                `
            },
            {
                name: 'device_alerts',
                sql: `
                    CREATE TABLE IF NOT EXISTS device_alerts (
                        alert_id SERIAL PRIMARY KEY,
                        device_id INTEGER NOT NULL REFERENCES device(device_id) ON DELETE CASCADE,
                        alert_type VARCHAR(100),
                        alert_description TEXT,
                        severity VARCHAR(20),
                        is_acknowledged BOOLEAN DEFAULT FALSE,
                        acknowledged_by INTEGER REFERENCES "user"(user_id) ON DELETE SET NULL,
                        acknowledged_at TIMESTAMP,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    );
                    CREATE INDEX IF NOT EXISTS idx_device_alerts_device_id ON device_alerts(device_id);
                    CREATE INDEX IF NOT EXISTS idx_device_alerts_created_at ON device_alerts(created_at);
                    CREATE INDEX IF NOT EXISTS idx_device_alerts_acknowledged ON device_alerts(is_acknowledged);
                `
            }
        ];
        console.log(`📝 Running ${migrations.length} migrations...\n`);
        for (const migration of migrations) {
            try {
                const statements = migration.sql.split(';').filter(s => s.trim());
                for (const statement of statements) {
                    if (statement.trim()) {
                        await pool.query(statement);
                    }
                }
                results.push({
                    name: migration.name,
                    success: true,
                    message: 'Created/verified'
                });
                console.log(`  ✓ ${migration.name}`);
            }
            catch (error) {
                results.push({
                    name: migration.name,
                    success: false,
                    message: error.message
                });
                console.error(`  ✗ ${migration.name}: ${error.message.substring(0, 80)}`);
            }
        }
        // Verify tables exist
        console.log('\n📊 Verifying tables...\n');
        const checkQuery = `
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name IN ('admin_audit_log', 'device_health', 'device_alerts')
            ORDER BY table_name;
        `;
        const verifyResult = await pool.query(checkQuery);
        const createdTables = verifyResult.rows.map((r) => r.table_name);
        const required = ['admin_audit_log', 'device_health', 'device_alerts'];
        let allPresent = true;
        required.forEach(table => {
            if (createdTables.includes(table)) {
                console.log(`  ✓ ${table}`);
            }
            else {
                console.log(`  ✗ ${table} (still missing)`);
                allPresent = false;
            }
        });
        // Check all required tables for admin backend
        console.log('\n🎯 Admin Backend Requirements (All):\n');
        const allTablesCheck = `
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
            ORDER BY table_name;
        `;
        const allTablesResult = await pool.query(allTablesCheck);
        const allTables = allTablesResult.rows.map((r) => r.table_name);
        const adminRequired = [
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
        let adminReady = true;
        adminRequired.forEach(table => {
            if (allTables.includes(table)) {
                console.log(`  ✓ ${table}`);
            }
            else {
                console.log(`  ✗ ${table} (MISSING)`);
                adminReady = false;
            }
        });
        console.log('\n' + '='.repeat(50));
        if (allPresent && adminReady) {
            console.log('✅ SUCCESS! All tables created and verified!');
            console.log('🚀 Admin backend is ready to use!');
        }
        else if (allPresent) {
            console.log('⚠️  Core tables created, some requirements still missing');
        }
        else {
            console.log('❌ Some tables failed to create');
        }
        console.log('='.repeat(50) + '\n');
    }
    catch (error) {
        console.error('❌ Migration failed:', error.message);
        process.exit(1);
    }
    finally {
        await pool.end();
    }
}
runMigrations();
