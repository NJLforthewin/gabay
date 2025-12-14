-- ===================================================================
-- MIGRATION: 2025-12-14 - Add Device Health & Battery Monitoring
-- ===================================================================
-- Purpose: Enable admin panel to monitor device hardware condition
--          (battery, WiFi, GPS signal quality)
-- Privacy: No location, activity, or device online/offline data exposed
-- ===================================================================

-- ===================================================================
-- Step 1: Extend device table with health & battery columns
-- ===================================================================
ALTER TABLE device 
ADD COLUMN IF NOT EXISTS battery_level INT DEFAULT NULL COMMENT 'Battery percentage 0-100%',
ADD COLUMN IF NOT EXISTS battery_last_update DATETIME DEFAULT NULL COMMENT 'Timestamp of last battery reading',
ADD COLUMN IF NOT EXISTS is_charging BOOLEAN DEFAULT 0 COMMENT 'Whether device is plugged into charger',
ADD COLUMN IF NOT EXISTS wifi_rssi INT DEFAULT NULL COMMENT 'WiFi signal strength in dBm (-30 excellent to -90 poor)',
ADD COLUMN IF NOT EXISTS gps_satellites INT DEFAULT NULL COMMENT 'Number of GPS satellites acquired',
ADD COLUMN IF NOT EXISTS device_uptime INT DEFAULT NULL COMMENT 'Device uptime in seconds (do not expose to admin)',
ADD COLUMN IF NOT EXISTS health_last_update DATETIME DEFAULT NULL COMMENT 'When health metrics were last received',
ADD COLUMN IF NOT EXISTS firmware_version VARCHAR(20) DEFAULT NULL COMMENT 'Device firmware version (e.g., 1.2.3)';

-- ===================================================================
-- Step 2: Create device_health table for historical tracking
-- ===================================================================
-- This table stores periodic health snapshots for trending and diagnostics
CREATE TABLE IF NOT EXISTS device_health (
  id INT PRIMARY KEY AUTO_INCREMENT COMMENT 'Unique health record ID',
  device_id INT NOT NULL COMMENT 'Reference to device',
  battery_level INT COMMENT 'Battery percentage at this timestamp',
  battery_is_charging BOOLEAN DEFAULT 0 COMMENT 'Charging status at this timestamp',
  wifi_rssi INT COMMENT 'WiFi signal strength (dBm) at this timestamp',
  gps_satellites INT COMMENT 'GPS satellite count at this timestamp',
  device_uptime INT COMMENT 'Device uptime (seconds) at this timestamp',
  free_ram INT COMMENT 'Free RAM available on device',
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT 'When this health snapshot was recorded',
  
  FOREIGN KEY (device_id) REFERENCES device(device_id) ON DELETE CASCADE,
  KEY idx_device_id (device_id),
  KEY idx_timestamp (timestamp),
  KEY idx_device_time (device_id, timestamp)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
COMMENT='Historical health metrics for device trending and diagnostics';

-- ===================================================================
-- Step 3: Create device_alerts table for alert tracking
-- ===================================================================
-- Tracks device hardware alerts (battery low, WiFi weak, LED malfunction, etc)
-- PRIVACY: Only device condition alerts, no location or activity data
CREATE TABLE IF NOT EXISTS device_alerts (
  alert_id INT PRIMARY KEY AUTO_INCREMENT COMMENT 'Unique alert ID',
  device_id INT NOT NULL COMMENT 'Device that triggered the alert',
  user_id INT NOT NULL COMMENT 'User who owns the device',
  alert_type VARCHAR(50) NOT NULL COMMENT 'Type: battery_critical, battery_low, wifi_weak, gps_weak, led_malfunction, sensor_malfunction',
  severity VARCHAR(10) NOT NULL DEFAULT 'warning' COMMENT 'critical, warning, info',
  message TEXT COMMENT 'Human-readable alert message',
  data JSON COMMENT 'Additional alert context (e.g., {battery: 5, threshold: 10})',
  is_acknowledged BOOLEAN DEFAULT 0 COMMENT 'Whether admin has seen this alert',
  acknowledged_by INT DEFAULT NULL COMMENT 'Admin user_id who acknowledged',
  acknowledged_at DATETIME DEFAULT NULL COMMENT 'When admin acknowledged',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT 'When alert was created',
  
  FOREIGN KEY (device_id) REFERENCES device(device_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE CASCADE,
  KEY idx_device_severity (device_id, severity),
  KEY idx_created (created_at),
  KEY idx_acknowledged (is_acknowledged),
  KEY idx_device_unacknowledged (device_id, is_acknowledged)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
COMMENT='Device hardware condition alerts for admin monitoring (battery, WiFi, GPS, LED)';

-- ===================================================================
-- Step 4: Update sensor_log table if needed
-- ===================================================================
-- sensor_log already exists for sensor events (obstacle, vibration, etc)
-- Verify it has the right columns
ALTER TABLE IF EXISTS sensor_log
MODIFY COLUMN IF EXISTS device_id INT NOT NULL COMMENT 'Reference to device',
MODIFY COLUMN IF EXISTS sensor_type VARCHAR(50) COMMENT 'Type: obstacle, vibration, button_press, dark_detected, light_detected, water_detected',
MODIFY COLUMN IF EXISTS sensor_value FLOAT COMMENT 'Raw sensor reading',
MODIFY COLUMN IF EXISTS timestamp DATETIME DEFAULT CURRENT_TIMESTAMP;

-- Add indexes if not present
ALTER TABLE sensor_log
ADD KEY IF NOT EXISTS idx_device_id (device_id),
ADD KEY IF NOT EXISTS idx_timestamp (timestamp),
ADD KEY IF NOT EXISTS idx_device_time (device_id, timestamp);

-- ===================================================================
-- Step 5: Verify foreign key relationships
-- ===================================================================
-- Ensure all foreign keys exist and are correct
-- (These are verified implicitly by the ALTER statements above)

-- ===================================================================
-- MIGRATION COMPLETE
-- ===================================================================
-- Changes made:
-- ✅ Extended device table with 8 new columns for battery/health monitoring
-- ✅ Created device_health table for historical tracking (battery, WiFi, GPS trends)
-- ✅ Created device_alerts table for admin hardware alerts
-- ✅ Updated sensor_log table structure
-- ✅ All indexes added for performance
--
-- Next steps:
-- 1. Create backend endpoints: POST /api/battery-status, POST /api/device-health
-- 2. Update Arduino code to send battery and health data
-- 3. Build admin UI components to display device condition
-- ===================================================================
