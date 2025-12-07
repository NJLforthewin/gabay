-- First, find the device_id for GL050
SELECT device_id, serial_number FROM device WHERE serial_number = 'GL050';

-- Then update the user to link GL050
UPDATE user SET device_id = (SELECT device_id FROM device WHERE serial_number = 'GL050' LIMIT 1) WHERE email = 'maxsancija@gmail.com';

-- Verify it was updated
SELECT user_id, email, first_name, last_name, device_id, is_verified FROM user WHERE email = 'maxsancija@gmail.com';
