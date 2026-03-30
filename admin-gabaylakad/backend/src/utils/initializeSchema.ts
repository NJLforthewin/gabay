import logger from './logger';
import { query } from './db';

/**
 * Initialize database schema
 * Creates missing tables if they don't exist
 */
export async function initializeDatabaseSchema(): Promise<void> {

    try {
        const isDev = process.env.NODE_ENV !== 'production';
        
        if (isDev) {
            logger.debug('🔧 Initializing database schema...\n');
        }

        // Check which tables exist
        const existingTablesResult = await query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
        `);
        const existingTables = new Set(existingTablesResult.rows.map(r => r.table_name));

        // 1. Create admin_audit_log table
        if (!existingTables.has('admin_audit_log')) {
            if (isDev) {
                logger.debug('📝 Creating admin_audit_log table...');
            }
            try {
                await query(`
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
                    )
                `);
                // Create indexes separately
                await query(`CREATE INDEX idx_admin_audit_user_id ON admin_audit_log(admin_user_id)`);
                await query(`CREATE INDEX idx_admin_audit_action ON admin_audit_log(action)`);
                await query(`CREATE INDEX idx_admin_audit_timestamp ON admin_audit_log(timestamp)`);
                if (isDev) {
                    logger.debug('  ✓ admin_audit_log created successfully\n');
                }
            } catch (error: any) {
                logger.error('  ✗ Failed to create admin_audit_log:', error.message.substring(0, 100));
            }
        } else {
            if (isDev) {
                logger.debug('  ℹ️  admin_audit_log already exists\n');
            }
        }

        // 2. Create device_health table
        if (!existingTables.has('device_health')) {
            if (isDev) {
                logger.debug('📝 Creating device_health table...');
            }
            try {
                await query(`
                    CREATE TABLE device_health (
                        device_health_id SERIAL PRIMARY KEY,
                        device_id INTEGER NOT NULL,
                        battery_level DECIMAL(5, 2),
                        signal_strength DECIMAL(5, 2),
                        last_sync TIMESTAMP,
                        status VARCHAR(50),
                        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        FOREIGN KEY (device_id) REFERENCES device(device_id) ON DELETE CASCADE
                    )
                `);
                // Create indexes separately
                await query(`CREATE INDEX idx_device_health_device_id ON device_health(device_id)`);
                await query(`CREATE INDEX idx_device_health_timestamp ON device_health(timestamp)`);
                if (isDev) {
                    logger.debug('  ✓ device_health created successfully\n');
                }
            } catch (error: any) {
                logger.error('  ✗ Failed to create device_health:', error.message.substring(0, 100));
            }
        } else {
            if (isDev) {
                logger.debug('  ℹ️  device_health already exists\n');
            }
        }

        // 3. Create device_alerts table
        if (!existingTables.has('device_alerts')) {
            if (isDev) {
                logger.debug('📝 Creating device_alerts table...');
            }
            try {
                await query(`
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
                    )
                `);
                // Create indexes separately
                await query(`CREATE INDEX idx_device_alerts_device_id ON device_alerts(device_id)`);
                await query(`CREATE INDEX idx_device_alerts_created_at ON device_alerts(created_at)`);
                await query(`CREATE INDEX idx_device_alerts_acknowledged ON device_alerts(is_acknowledged)`);
                if (isDev) {
                    logger.debug('  ✓ device_alerts created successfully\n');
                }
            } catch (error: any) {
                logger.error('  ✗ Failed to create device_alerts:', error.message.substring(0, 100));
            }
        } else {
            if (isDev) {
                logger.debug('  ℹ️  device_alerts already exists\n');
            }
        }

        // Verify all required tables exist
        const finalResult = await query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
            ORDER BY table_name
        `);

        const finalTables = finalResult.rows.map(r => r.table_name);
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

        let allPresentRequired = true;
        const missingTables: string[] = [];
        
        required.forEach(table => {
            if (!finalTables.includes(table)) {
                allPresentRequired = false;
                missingTables.push(table);
            }
        });

        if (isDev) {
            logger.debug('🎯 Schema Verification:');
            required.forEach(table => {
                if (finalTables.includes(table)) {
                    logger.debug(`  ✓ ${table}`);
                } else {
                    logger.debug(`  ✗ ${table} (MISSING)`);
                }
            });
        }

        if (allPresentRequired) {
            if (isDev) {
                logger.debug('\n✨ All required tables are present!\n');
            } else {
                logger.info('[admin] Schema verification completed');
            }
        } else {
            logger.warn(`⚠️  Missing tables: ${missingTables.join(', ')}`);
        }
    } catch (error: any) {
        logger.error('❌ Schema initialization error:', error.message);
    }
}
