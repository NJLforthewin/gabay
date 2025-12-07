const mysql = require('mysql2/promise');

(async () => {
  try {
    const conn = await mysql.createConnection({
      host: '153.92.15.31',
      user: 'u875409848_sancija',
      password: 'F7p|CEkY*bgh',
      database: 'u875409848_sancija'
    });
    
    console.log('\n=== Night Reflector Status Table ===');
    const [rows] = await conn.query('SELECT * FROM night_reflector_status ORDER BY timestamp DESC LIMIT 10');
    console.log('Total records:', rows.length);
    console.table(rows);
    
    console.log('\n=== Activity Log (Dark/Light Events) ===');
    const [actRows] = await conn.query("SELECT device_id, event_type, payload, timestamp FROM activity_log WHERE event_type IN ('dark_detected', 'light_detected') ORDER BY timestamp DESC LIMIT 10");
    console.log('Total records:', actRows.length);
    console.table(actRows);
    
    console.log('\n=== User Device Mapping ===');
    const [userRows] = await conn.query('SELECT u.user_id, u.device_id, d.serial_number FROM user u LEFT JOIN device d ON u.device_id = d.device_id LIMIT 5');
    console.table(userRows);
    
    await conn.end();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
})();
