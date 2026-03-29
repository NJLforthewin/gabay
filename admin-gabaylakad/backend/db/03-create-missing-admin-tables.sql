-- ==================================================
-- Create Missing Tables for Admin Backend
-- ==================================================

-- 1. Admin Audit Log Table (MISSING)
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
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_user_id) REFERENCES "user"(user_id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_user_id ON admin_audit_log(admin_user_id);
CREATE INDEX IF NOT EXISTS idx_admin_audit_action ON admin_audit_log(action);
CREATE INDEX IF NOT EXISTS idx_admin_audit_timestamp ON admin_audit_log(timestamp);

-- 2. Device Health Table (MISSING)
CREATE TABLE IF NOT EXISTS device_health (
    device_health_id SERIAL PRIMARY KEY,
    device_id INTEGER NOT NULL,
    battery_level DECIMAL(5, 2),
    signal_strength DECIMAL(5, 2),
    last_sync TIMESTAMP,
    status VARCHAR(50),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES device(device_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_device_health_device_id ON device_health(device_id);
CREATE INDEX IF NOT EXISTS idx_device_health_timestamp ON device_health(timestamp);

-- 3. Device Alerts Table (MISSING)
CREATE TABLE IF NOT EXISTS device_alerts (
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

CREATE INDEX IF NOT EXISTS idx_device_alerts_device_id ON device_alerts(device_id);
CREATE INDEX IF NOT EXISTS idx_device_alerts_created_at ON device_alerts(created_at);
CREATE INDEX IF NOT EXISTS idx_device_alerts_acknowledged ON device_alerts(is_acknowledged);
