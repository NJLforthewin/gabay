const mysql = require('mysql2/promise');

(async () => {
  try {
    const conn = await mysql.createConnection({
      host: '153.92.15.31',
      user: 'u875409848_sancija',
      password: 'F7p|CEkY*bgh',
      database: 'u875409848_sancija'
    });
    
    console.log('\n=== Battery Status (Latest) ===');
    const [battery] = await conn.query('SELECT * FROM battery_status WHERE device_id = 118 ORDER BY timestamp DESC LIMIT 3');
    console.table(battery);
    
    console.log('\n=== Emergency Alerts ===');
    const [alerts] = await conn.query('SELECT * FROM alert WHERE device_id = 118 ORDER BY created_at DESC LIMIT 5');
    console.table(alerts);
    
    console.log('\n=== Activity Log (Device Activities, no sensors) ===');
    const [activities] = await conn.query("SELECT device_id, event_type, timestamp FROM activity_log WHERE device_id = 118 AND event_type NOT IN ('obstacle', 'vibration', 'button_press', 'gsm_status', 'water_detected', 'error', 'dark_detected', 'light_detected') ORDER BY timestamp DESC LIMIT 5");
    console.table(activities);
    
    console.log('\n=== Location Log ===');
    const [locations] = await conn.query('SELECT * FROM location_log WHERE device_id = 118 ORDER BY timestamp DESC LIMIT 3');
    console.table(locations);
    
    console.log('\n=== Water Detector Status ===');
    const [water] = await conn.query('SELECT * FROM water_detector_status WHERE device_id = 118 ORDER BY timestamp DESC LIMIT 3');
    console.table(water);
    
    console.log('\n=== Device Status ===');
    const [deviceStatus] = await conn.query('SELECT * FROM device_status WHERE device_id = 118');
    console.table(deviceStatus);
    
    await conn.end();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
})();
