-- PostgreSQL Schema for GabayLakad
-- ==========================================
-- 1. INDEPENDENT TABLES (Create these first)
-- ==========================================

-- Table: user
-- PostgreSQL sequence for user_id
CREATE SEQUENCE IF NOT EXISTS user_user_id_seq;

CREATE TABLE IF NOT EXISTS "user" (
  user_id INT PRIMARY KEY DEFAULT nextval('user_user_id_seq'),
  name VARCHAR(100) NOT NULL,
  blind_full_name VARCHAR(100),
  blind_age INT,
  blind_phone_number VARCHAR(20),
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  phone_number VARCHAR(20) NOT NULL,
  impairment_level VARCHAR(50) NOT NULL,
  device_id INT,
  password VARCHAR(255) NOT NULL,
  password_changed_at TIMESTAMP,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verification_code VARCHAR(10),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  deleted_at TIMESTAMP,
  deleted_by INT,
  deactivated_at TIMESTAMP,
  deactivated_by INT,
  deactivation_reason VARCHAR(255),
  restore_by TIMESTAMP,
  user_type VARCHAR(20) DEFAULT 'caregiver',
  is_system_admin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  refresh_token VARCHAR(255),
  relationship VARCHAR(50),
  reset_token VARCHAR(255),
  reset_token_expires TIMESTAMP,
  avatar VARCHAR(255),
  terms_accepted_at TIMESTAMP,
  privacy_accepted_at TIMESTAMP
);

CREATE INDEX idx_user_email ON "user"(email);

-- Table: device
CREATE SEQUENCE IF NOT EXISTS device_device_id_seq;

CREATE TABLE IF NOT EXISTS device (
  device_id INT PRIMARY KEY DEFAULT nextval('device_device_id_seq'),
  serial_number VARCHAR(100) NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_device_serial ON device(serial_number);

-- Table: contact
CREATE SEQUENCE IF NOT EXISTS contact_contact_id_seq;

CREATE TABLE IF NOT EXISTS contact (
  contact_id INT PRIMARY KEY DEFAULT nextval('contact_contact_id_seq'),
  name VARCHAR(100) NOT NULL,
  phone_number VARCHAR(20) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  google_id VARCHAR(128),
  email VARCHAR(100),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_contact_phone ON contact(phone_number);

-- Table: location
CREATE SEQUENCE IF NOT EXISTS location_location_id_seq;

CREATE TABLE IF NOT EXISTS location (
  location_id INT PRIMARY KEY DEFAULT nextval('location_location_id_seq'),
  name VARCHAR(255) NOT NULL,
  latitude FLOAT NOT NULL,
  longitude FLOAT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_location_latlng ON location(latitude, longitude);

-- ==========================================
-- 2. DEPENDENT TABLES (Create these second)
-- ==========================================

-- Table: location_log
CREATE SEQUENCE IF NOT EXISTS location_log_log_id_seq;

CREATE TABLE IF NOT EXISTS location_log (
  log_id INT PRIMARY KEY DEFAULT nextval('location_log_log_id_seq'),
  device_id INT NOT NULL REFERENCES device(device_id) ON DELETE CASCADE,
  serial_number VARCHAR(100),
  latitude FLOAT NOT NULL,
  longitude FLOAT NOT NULL,
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  altitude FLOAT,
  speed FLOAT,
  heading FLOAT,
  accuracy FLOAT,
  signal_strength INT,
  street_name VARCHAR(255),
  barangay VARCHAR(255),
  city_name VARCHAR(255),
  place_name VARCHAR(255),
  context_tag VARCHAR(255),
  poi_name VARCHAR(255),
  poi_type VARCHAR(100),
  poi_distance_m INT,
  poi_distance_km FLOAT,
  poi_lat FLOAT,
  poi_lon FLOAT,
  poi_distance FLOAT
);

CREATE INDEX idx_loc_device_id ON location_log(device_id);
CREATE INDEX idx_loc_latitude ON location_log(latitude);
CREATE INDEX idx_loc_timestamp ON location_log(timestamp);
CREATE INDEX idx_location_device_timestamp ON location_log(device_id, timestamp);

-- Table: device_status
CREATE TABLE IF NOT EXISTS device_status (
  device_id INT PRIMARY KEY REFERENCES device(device_id) ON DELETE CASCADE,
  obstacle_distance FLOAT,
  obstacle_severity VARCHAR(10),
  gsm_connected BOOLEAN,
  gsm_signal_strength INT,
  button_action VARCHAR(10),
  vibration_pattern INT,
  vibration_duration INT,
  water_detected BOOLEAN DEFAULT FALSE,
  water_sensor_value INT,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Table: device_power_control
CREATE TABLE IF NOT EXISTS device_power_control (
  device_id INT PRIMARY KEY REFERENCES device(device_id) ON DELETE CASCADE,
  power_status VARCHAR(10) DEFAULT 'ON' CHECK (power_status IN ('ON', 'OFF')),
  last_heartbeat TIMESTAMP,
  is_online BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table: device_heartbeat
CREATE SEQUENCE IF NOT EXISTS device_heartbeat_heartbeat_id_seq;

CREATE TABLE IF NOT EXISTS device_heartbeat (
  heartbeat_id INT PRIMARY KEY DEFAULT nextval('device_heartbeat_heartbeat_id_seq'),
  device_id INT NOT NULL UNIQUE REFERENCES device(device_id) ON DELETE CASCADE,
  last_activity TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_online BOOLEAN DEFAULT TRUE,
  consecutive_failures INT DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_heartbeat_device ON device_heartbeat(device_id);

-- Table: emergency_log
CREATE SEQUENCE IF NOT EXISTS emergency_log_id_seq;

CREATE TABLE IF NOT EXISTS emergency_log (
  id INT PRIMARY KEY DEFAULT nextval('emergency_log_id_seq'),
  device_id INT NOT NULL REFERENCES device(device_id) ON DELETE CASCADE,
  event_type VARCHAR(64) NOT NULL,
  status VARCHAR(64),
  triggered_by VARCHAR(100),
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_emergency_device_time ON emergency_log(device_id, timestamp);

-- Table: alert
CREATE SEQUENCE IF NOT EXISTS alert_alert_id_seq;

CREATE TABLE IF NOT EXISTS alert (
  alert_id INT PRIMARY KEY DEFAULT nextval('alert_alert_id_seq'),
  device_id INT NOT NULL REFERENCES device(device_id) ON DELETE CASCADE,
  serial_number VARCHAR(100),
  user_id INT NOT NULL REFERENCES "user"(user_id) ON DELETE CASCADE,
  alert_type VARCHAR(50) NOT NULL,
  alert_description TEXT NOT NULL,
  trigger_type VARCHAR(50),
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_resolved BOOLEAN DEFAULT FALSE,
  resolved_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_alert_device_id ON alert(device_id);
CREATE INDEX idx_alert_user_id ON alert(user_id);
CREATE INDEX idx_alert_type_timestamp ON alert(alert_type, timestamp);

-- Table: gps_tracking
CREATE SEQUENCE IF NOT EXISTS gps_tracking_gps_track_id_seq;

CREATE TABLE IF NOT EXISTS gps_tracking (
  gps_track_id INT PRIMARY KEY DEFAULT nextval('gps_tracking_gps_track_id_seq'),
  device_id INT NOT NULL REFERENCES device(device_id) ON DELETE CASCADE,
  serial_number VARCHAR(100),
  latitude FLOAT NOT NULL,
  longitude FLOAT NOT NULL,
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_gps_device_id ON gps_tracking(device_id);
CREATE INDEX idx_gps_lat_long ON gps_tracking(latitude, longitude);

-- Table: sensor_log
CREATE SEQUENCE IF NOT EXISTS sensor_log_sens_log_id_seq;

CREATE TABLE IF NOT EXISTS sensor_log (
  sens_log_id INT PRIMARY KEY DEFAULT nextval('sensor_log_sens_log_id_seq'),
  device_id INT NOT NULL REFERENCES device(device_id) ON DELETE CASCADE,
  sensor_type VARCHAR(50) NOT NULL,
  sensor_value JSONB,
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sensor_device_id ON sensor_log(device_id);
CREATE INDEX idx_sensor_type_timestamp ON sensor_log(sensor_type, timestamp);

-- Table: user_contact
CREATE SEQUENCE IF NOT EXISTS user_contact_user_contact_id_seq;

CREATE TABLE IF NOT EXISTS user_contact (
  user_contact_id INT PRIMARY KEY DEFAULT nextval('user_contact_user_contact_id_seq'),
  contact_id INT NOT NULL REFERENCES contact(contact_id) ON DELETE CASCADE,
  user_id INT NOT NULL REFERENCES "user"(user_id) ON DELETE CASCADE,
  relationship VARCHAR(50) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_uc_contact_id ON user_contact(contact_id);
CREATE INDEX idx_uc_user_id ON user_contact(user_id);
CREATE INDEX idx_uc_relationship ON user_contact(relationship);

-- Table: battery_status
CREATE SEQUENCE IF NOT EXISTS battery_status_battery_id_seq;

CREATE TABLE IF NOT EXISTS battery_status (
  battery_id INT PRIMARY KEY DEFAULT nextval('battery_status_battery_id_seq'),
  device_id INT NOT NULL REFERENCES device(device_id) ON DELETE CASCADE,
  battery_level NUMERIC(5,2) NOT NULL,
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_battery_device ON battery_status(device_id);
CREATE INDEX idx_battery_timestamp ON battery_status(timestamp);
CREATE INDEX idx_battery_device_timestamp ON battery_status(device_id, timestamp);

-- Table: night_reflector_status
CREATE SEQUENCE IF NOT EXISTS night_reflector_status_reflector_id_seq;

CREATE TABLE IF NOT EXISTS night_reflector_status (
  reflector_id INT PRIMARY KEY DEFAULT nextval('night_reflector_status_reflector_id_seq'),
  device_id INT NOT NULL REFERENCES device(device_id) ON DELETE CASCADE,
  status VARCHAR(10) NOT NULL CHECK (status IN ('on', 'off')),
  payload JSONB,
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_reflector_device_time ON night_reflector_status(device_id, timestamp);

-- Table: water_detector_status
CREATE SEQUENCE IF NOT EXISTS water_detector_status_water_id_seq;

CREATE TABLE IF NOT EXISTS water_detector_status (
  water_id INT PRIMARY KEY DEFAULT nextval('water_detector_status_water_id_seq'),
  device_id INT NOT NULL REFERENCES device(device_id) ON DELETE CASCADE,
  detected BOOLEAN NOT NULL DEFAULT FALSE,
  sensor_value INT,
  sensitivity_level INT DEFAULT 500,
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_water_device_time ON water_detector_status(device_id, timestamp);

-- Table: activity_log
CREATE SEQUENCE IF NOT EXISTS activity_log_id_seq;

CREATE TABLE IF NOT EXISTS activity_log (
  id INT PRIMARY KEY DEFAULT nextval('activity_log_id_seq'),
  device_id INT NOT NULL REFERENCES device(device_id) ON DELETE CASCADE,
  event_type VARCHAR(64) NOT NULL,
  payload JSONB,
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_activity_device_time ON activity_log(device_id, timestamp);

-- Table: user_activity_log
CREATE SEQUENCE IF NOT EXISTS user_activity_log_id_seq;

CREATE TABLE IF NOT EXISTS user_activity_log (
  id INT PRIMARY KEY DEFAULT nextval('user_activity_log_id_seq'),
  user_id INT NOT NULL REFERENCES "user"(user_id) ON DELETE CASCADE,
  action_type VARCHAR(64) NOT NULL,
  payload JSONB,
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_user_activity_time ON user_activity_log(user_id, timestamp);
CREATE INDEX idx_action_type ON user_activity_log(action_type);

-- ==========================================
-- 3. VIEWS (Create these last)
-- ==========================================

-- View: location_logs_view - Get all location logs ordered by timestamp
CREATE OR REPLACE VIEW location_logs_view AS
SELECT
  device_id,
  latitude,
  longitude,
  timestamp,
  created_at
FROM location_log
ORDER BY timestamp DESC;

-- View: dashboard_latest - Get latest device status info
CREATE OR REPLACE VIEW dashboard_latest AS
SELECT
  d.device_id,
  d.serial_number,
  ds.obstacle_distance,
  ds.obstacle_severity,
  ds.gsm_connected,
  ds.gsm_signal_strength,
  ds.button_action,
  ds.vibration_pattern,
  ds.vibration_duration,
  ds.updated_at AS status_updated_at
FROM device d
LEFT JOIN device_status ds ON d.device_id = ds.device_id;
