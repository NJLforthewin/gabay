const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: '153.92.15.31',
    user: 'u875409848_sancija',
    password: 'F7p|CEkY*bgh',
    database: 'u875409848_sancija',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

async function main() {
    try {
        console.log('\n=== FIXING USER DEVICE ASSIGNMENTS ===\n');
        
        // Find users without device_id
        const [usersWithoutDevice] = await pool.query(`
            SELECT u.user_id, u.email FROM user u WHERE u.device_id IS NULL
        `);
        
        console.log(`Found ${usersWithoutDevice.length} users without device_id:`);
        usersWithoutDevice.forEach(row => {
            console.log(`  - user_id=${row.user_id}, email=${row.email}`);
        });
        
        // Get available devices (not assigned to any verified user)
        const [availableDevices] = await pool.query(`
            SELECT d.device_id, d.serial_number
            FROM device d
            LEFT JOIN user u ON d.device_id = u.device_id AND u.is_verified = 1
            WHERE u.user_id IS NULL
            ORDER BY d.serial_number
        `);
        
        console.log(`\nAvailable devices: ${availableDevices.length}`);
        
        if (usersWithoutDevice.length > 0 && availableDevices.length > 0) {
            // Assign first available device to first user without device
            const user = usersWithoutDevice[0];
            const device = availableDevices[0];
            
            console.log(`\n✓ Assigning device GL002 to ${user.email}...`);
            
            await pool.query(
                'UPDATE user SET device_id = ? WHERE user_id = ?',
                [device.device_id, user.user_id]
            );
            
            console.log(`✓ Done! User ${user.email} now has device_id=${device.device_id} (${device.serial_number})`);
        }
        
        // Verify final state
        console.log('\n=== FINAL STATE ===\n');
        const [finalUsers] = await pool.query(`
            SELECT 
                u.user_id, 
                u.email, 
                d.serial_number
            FROM user u
            LEFT JOIN device d ON u.device_id = d.device_id
        `);
        
        finalUsers.forEach(row => {
            console.log(`- ${row.email} → ${row.serial_number || 'NO DEVICE'}`);
        });
        
        await pool.end();
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

main();
