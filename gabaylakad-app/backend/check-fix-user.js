const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

async function checkUsers() {
  try {
    const connection = await pool.getConnection();
    
    console.log('\n=== ALL USERS IN DATABASE ===\n');
    const [users] = await connection.query(
      'SELECT user_id, email, first_name, last_name, phone_number, created_at FROM user ORDER BY user_id DESC LIMIT 20'
    );
    
    console.table(users);
    
    if (users.length > 0) {
      const latestUser = users[0];
      console.log('\n=== LATEST USER DETAILS ===');
      console.log('User ID:', latestUser.user_id);
      console.log('Email:', latestUser.email || 'NOT SET');
      console.log('Name:', latestUser.first_name, latestUser.last_name || 'NOT SET');
      console.log('Phone:', latestUser.phone_number || 'NOT SET');
      
      // Check if we need to update
      if (!latestUser.email || !latestUser.first_name) {
        console.log('\n⚠️  User data is incomplete. Let\'s update it...');
        
        const [result] = await connection.query(
          `UPDATE user SET 
            first_name = ?, 
            last_name = ?, 
            email = ?, 
            phone_number = ? 
          WHERE user_id = ?`,
          [
            latestUser.first_name || 'Test',
            latestUser.last_name || 'User',
            latestUser.email || 'test@example.com',
            latestUser.phone_number || '555-0000',
            latestUser.user_id
          ]
        );
        
        console.log('✓ User updated:', result.affectedRows, 'rows');
      }
    }
    
    connection.release();
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

checkUsers();
