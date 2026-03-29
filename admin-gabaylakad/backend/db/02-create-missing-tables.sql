-- ==================================================
-- Create Missing Tables for Admin Backend
-- ==================================================

-- 1. Battery Status Table
CREATE TABLE IF NOT EXISTS battery_status (
    battery_status_id SERIAL PRIMARY KEY,
    device_id INTEGER NOT NULL,
    battery_level DECIMAL(5, 2),
    status VARCHAR(50),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES device(device_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_battery_device_id ON battery_status(device_id);
CREATE INDEX IF NOT EXISTS idx_battery_timestamp ON battery_status(timestamp);

-- 2. Admin Audit Log Table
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

-- 3. Device Health Table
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

-- 4. Device Alerts Table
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

-- 5. Sensor Log Table
CREATE TABLE IF NOT EXISTS sensor_log (
    sensor_log_id SERIAL PRIMARY KEY,
    device_id INTEGER NOT NULL,
    sensor_type VARCHAR(100),
    sensor_value VARCHAR(255),
    raw_value DECIMAL(10, 4),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES device(device_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sensor_log_device_id ON sensor_log(device_id);
CREATE INDEX IF NOT EXISTS idx_sensor_log_sensor_type ON sensor_log(sensor_type);
CREATE INDEX IF NOT EXISTS idx_sensor_log_timestamp ON sensor_log(timestamp);

-- 6. Night Reflector Status Table
CREATE TABLE IF NOT EXISTS night_reflector_status (
    reflector_status_id SERIAL PRIMARY KEY,
    device_id INTEGER NOT NULL,
    status VARCHAR(50),
    led_brightness DECIMAL(5, 2),
    detection_range DECIMAL(10, 2),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES device(device_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_night_reflector_device_id ON night_reflector_status(device_id);
CREATE INDEX IF NOT EXISTS idx_night_reflector_timestamp ON night_reflector_status(timestamp);

-- 7. Location Log Table (if doesn't exist)
CREATE TABLE IF NOT EXISTS location_log (
    location_log_id SERIAL PRIMARY KEY,
    device_id INTEGER NOT NULL,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    accuracy DECIMAL(10, 2),
    altitude DECIMAL(10, 2),
    speed DECIMAL(10, 2),
    heading DECIMAL(10, 2),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES device(device_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_location_log_device_id ON location_log(device_id);
CREATE INDEX IF NOT EXISTS idx_location_log_timestamp ON location_log(timestamp);

-- 8. Alert Table (for general alerts, if doesn't exist)
CREATE TABLE IF NOT EXISTS alert (
    alert_id SERIAL PRIMARY KEY,
    device_id INTEGER,
    user_id INTEGER,
    serial_number VARCHAR(100),
    alert_type VARCHAR(100),
    alert_description TEXT,
    trigger_type VARCHAR(100),
    is_acknowledged BOOLEAN DEFAULT FALSE,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_id) REFERENCES device(device_id) ON DELETE SET NULL,
    FOREIGN KEY (user_id) REFERENCES "user"(user_id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_alert_device_id ON alert(device_id);
CREATE INDEX IF NOT EXISTS idx_alert_user_id ON alert(user_id);
CREATE INDEX IF NOT EXISTS idx_alert_timestamp ON alert(timestamp);

-- ===================================
-- Grant Permissions
-- ===================================
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres;
-- GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO postgres;
