-- ============================================
-- Admin API Test Setup Script
-- ============================================
-- Run these commands to set up for testing

-- Step 1: Make user_id=1 a super admin
UPDATE user 
SET user_type='super_admin', is_system_admin=1 
WHERE user_id=1;

-- Step 2: Activate device 118 (serial 050)
UPDATE device 
SET is_active=1, activated_by=1, activated_at=NOW() 
WHERE device_id=118;

-- Verify the changes
SELECT '=== User 1 (Admin) ===' as info;
SELECT user_id, email, name, user_type, is_system_admin FROM user WHERE user_id=1;

SELECT '=== Device 118 (050) ===' as info;
SELECT device_id, serial_number, is_active, activated_by, activated_at FROM device WHERE device_id=118;

-- Check current state
SELECT '=== Current Device Stats ===' as info;
SELECT 
  COUNT(*) as total,
  SUM(CASE WHEN is_active=1 THEN 1 ELSE 0 END) as active,
  SUM(CASE WHEN is_active=0 THEN 1 ELSE 0 END) as inactive,
  SUM(CASE WHEN device_id IN (SELECT device_id FROM user WHERE is_verified=1) THEN 1 ELSE 0 END) as in_use
FROM device;

SELECT '=== Current User Stats ===' as info;
SELECT 
  COUNT(*) as total,
  SUM(CASE WHEN is_verified=1 THEN 1 ELSE 0 END) as verified,
  SUM(CASE WHEN user_type='super_admin' THEN 1 ELSE 0 END) as admins
FROM user;
