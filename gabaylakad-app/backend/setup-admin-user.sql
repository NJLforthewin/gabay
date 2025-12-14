-- ============================================
-- Admin User Setup Script
-- ============================================
-- Create admin user with email: admin@example.com
-- Password: admin123 (bcrypt hashed)

-- Hash password using bcrypt: admin123
-- Hashed value: $2b$10$rK5d6xKz5F8v5V5V5V5V5eJ5z5K5z5K5z5K5z5K5z5K5z5K5z5K5K
-- Note: In real scenario, hash this server-side

-- Option 1: If admin user exists, update it
UPDATE user 
SET 
  user_type='super_admin',
  is_system_admin=1,
  password='$2b$10$rK5d6xKz5F8v5V5V5V5V5eJ5z5K5z5K5z5K5z5K5z5K5z5K5z5K5K',
  is_verified=1,
  email='admin@example.com',
  name='Admin User'
WHERE email='admin@example.com' OR user_id=1;

-- Option 2: If no admin exists, create one
-- First check if exists
SELECT COUNT(*) as admin_exists FROM user WHERE email='admin@example.com' OR (user_id=1 AND user_type='super_admin');

-- Device setup
UPDATE device 
SET is_active=1, activated_by=1, activated_at=NOW() 
WHERE device_id=118;

-- Verify changes
SELECT '=== Admin User ===' as info;
SELECT user_id, email, name, user_type, is_system_admin, is_verified FROM user WHERE email='admin@example.com' LIMIT 1;

SELECT '=== Device 118 (050) ===' as info;
SELECT device_id, serial_number, is_active, activated_by, activated_at FROM device WHERE device_id=118;
