const mysql = require('mysql2/promise');

(async () => {
  try {
    const conn = await mysql.createConnection({
      host: '153.92.15.31',
      user: 'u875409848_sancija',
      password: 'F7p|CEkY*bgh',
      database: 'u875409848_sancija'
    });
    
    console.log('\n=== Simulating getUserActivityLog API call for user_id 2 ===');
    
    const userId = 2;
    const limit = 10;
    const offset = 0;
    
    const [rows] = await conn.query(
      `SELECT id, action_type, payload, timestamp 
       FROM user_activity_log 
       WHERE user_id = ? 
       ORDER BY timestamp DESC 
       LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );
    
    console.log('Raw DB Response:');
    console.table(rows.slice(0, 5));
    
    console.log('\n=== Formatted Response (as API would return) ===');
    const actionMessages = {
        'login': 'Logged in',
        'logout': 'Logged out',
        'register': 'Created account',
        'verifyEmail': 'Verified email',
        'changePassword': 'Changed password',
        'resetPassword': 'Reset password',
        'forgotPassword': 'Requested password reset',
        'profile_updated': 'Updated profile',
        'avatar_changed': 'Changed avatar',
        'relationship_updated': 'Updated relationship',
        'emergency_alert_triggered': 'Triggered emergency alert',
        'blind_profile_updated': 'Updated blind profile'
    };

    const formattedActivities = rows.map((activity) => ({
        id: activity.id,
        action_type: activity.action_type,
        message: actionMessages[activity.action_type] || activity.action_type,
        timestamp: activity.timestamp,
        payload: activity.payload
    }));

    console.log('Count:', formattedActivities.length);
    console.table(formattedActivities.slice(0, 5));
    
    console.log('\n=== Final API Response ===');
    console.log(JSON.stringify({
        success: true,
        data: formattedActivities,
        count: formattedActivities.length
    }, null, 2));
    
    await conn.end();
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
})();
