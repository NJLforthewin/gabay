const mysql = require('mysql2/promise');

const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'gabay_db',
  port: 3306
};

async function diagnose() {
  let pool;
  try {
    pool = mysql.createPool(dbConfig);
    
    console.log('\n[DIAGNOSE] Checking maxsancija@gmail.com account...\n');
    
    const [userRows] = await pool.query(
      'SELECT user_id, email, first_name, last_name, device_id, is_verified, password FROM user WHERE email = ?',
      ['maxsancija@gmail.com']
    );
    
    if (!userRows || userRows.length === 0) {
      console.error('❌ User not found in database');
      await pool.end();
      process.exit(1);
    }
    
    const user = userRows[0];
    console.log('📋 User Account Status:');
    console.log(`   Email: ${user.email}`);
    console.log(`   Name: ${user.first_name} ${user.last_name}`);
    console.log(`   User ID: ${user.user_id}`);
    console.log(`   Device ID: ${user.device_id}`);
    console.log(`   Is Verified: ${user.is_verified}`);
    console.log(`   Has Password Hash: ${user.password ? '✓' : '❌'}\n`);
    
    if (!user.device_id) {
      console.error('❌ PROBLEM: User has NO device_id assigned!');
      console.error('   This is why login is failing.\n');
      
      // Check for GL050 device
      const [deviceRows] = await pool.query('SELECT device_id, serial_number FROM device WHERE serial_number = ?', ['GL050']);
      if (deviceRows && deviceRows.length > 0) {
        const device = deviceRows[0];
        console.log(`✓ Found GL050 device (ID: ${device.device_id})`);
        console.log(`   Fixing user account...\n`);
        
        await pool.query('UPDATE user SET device_id = ? WHERE user_id = ?', [device.device_id, user.user_id]);
        console.log('✓ FIXED! Device GL050 is now assigned to your account.\n');
      }
    } else {
      console.log('✓ User has a device_id assigned');
      const [deviceRows] = await pool.query('SELECT serial_number FROM device WHERE device_id = ?', [user.device_id]);
      if (deviceRows && deviceRows.length > 0) {
        console.log(`   Device Serial: ${deviceRows[0].serial_number}\n`);
      }
    }
    
    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (pool) await pool.end();
    process.exit(1);
  }
}

diagnose();
