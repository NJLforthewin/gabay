-- Test script: Insert fake activity data to test dashboard display
-- After testing, run the DELETE statements at the bottom to clean up

-- INSERT TEST DATA INTO activity_log
INSERT INTO activity_log (device_id, event_type, payload, timestamp) VALUES
(118, 'walking', '{"step_count": 42, "distance": 15.5, "speed": 1.2}', NOW() - INTERVAL 5 MINUTE),
(118, 'walking', '{"step_count": 38, "distance": 12.3, "speed": 1.1}', NOW() - INTERVAL 4 MINUTE),
(118, 'idle', '{"duration_ms": 3000, "location": "office"}', NOW() - INTERVAL 3 MINUTE),
(118, 'walking', '{"step_count": 55, "distance": 22.1, "speed": 1.5}', NOW() - INTERVAL 2 MINUTE),
(118, 'running', '{"speed": 8.5, "distance": 50.2}', NOW() - INTERVAL 1 MINUTE),
(118, 'idle', '{"duration_ms": 5000}', NOW());

-- Verify the data was inserted
SELECT 'INSERTED TEST DATA:' as Status;
SELECT id, device_id, event_type, payload, timestamp FROM activity_log WHERE device_id = 118 ORDER BY timestamp DESC LIMIT 10;

-- Count total rows
SELECT CONCAT('Total activity_log rows: ', COUNT(*)) as Count FROM activity_log WHERE device_id = 118;

-- ============================================================================
-- TO DELETE TEST DATA AFTER TESTING, RUN THIS SECTION:
-- ============================================================================
-- DELETE FROM activity_log WHERE device_id = 118 AND timestamp > DATE_SUB(NOW(), INTERVAL 10 MINUTE);
-- SELECT 'DELETED TEST DATA' as Status;
-- SELECT COUNT(*) as RemainingRows FROM activity_log WHERE device_id = 118;
