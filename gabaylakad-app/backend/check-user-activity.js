const mysql = require('mysql2/promise');

(async () => {
  try {
    const conn = await mysql.createConnection({
      host: '153.92.15.31',
      user: 'u875409848_sancija',
      password: 'F7p|CEkY*bgh',
      database: 'u875409848_sancija'
    });
    
    console.log('\n=== User Activity Log for User 2 ===');
    const [activityLogs] = await conn.query('SELECT * FROM user_activity_log WHERE user_id = 2 ORDER BY timestamp DESC LIMIT 20');
    console.log('Total records for user_id 2:', activityLogs.length);
    console.table(activityLogs);
    
    console.log('\n=== All Users in user_activity_log ===');
    const [allUsers] = await conn.query('SELECT user_id, COUNT(*) as count FROM user_activity_log GROUP BY user_id');
    console.table(allUsers);
    
    console.log('\n=== User to Device Mapping ===');
    const [userDeviceMap] = await conn.query('SELECT user_id, device_id FROM user');
    console.table(userDeviceMap);
    
    await conn.end();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
})();
