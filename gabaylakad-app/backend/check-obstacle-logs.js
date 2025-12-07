const mysql = require('mysql2/promise');

(async () => {
  try {
    const conn = await mysql.createConnection({
      host: '153.92.15.31',
      user: 'u875409848_sancija',
      password: 'F7p|CEkY*bgh',
      database: 'u875409848_sancija'
    });
    
    console.log('\n=== Obstacle Events in Activity Log ===');
    const [rows] = await conn.query("SELECT device_id, event_type, payload, timestamp FROM activity_log WHERE event_type = 'obstacle' ORDER BY timestamp DESC LIMIT 10");
    console.log('Total obstacle records:', rows.length);
    console.table(rows);
    
    console.log('\n=== All Sensor Events ===');
    const [allRows] = await conn.query("SELECT device_id, event_type, COUNT(*) as count FROM activity_log WHERE event_type IN ('obstacle', 'button_press', 'vibration', 'gsm_status') GROUP BY event_type");
    console.table(allRows);
    
    await conn.end();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
})();
