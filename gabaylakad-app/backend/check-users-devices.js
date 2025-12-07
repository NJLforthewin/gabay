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

async function checkUsersDevices() {
    try {
        console.log('\n=== USER & DEVICE INFORMATION ===\n');

        // Total users
        const [userCount] = await pool.query('SELECT COUNT(*) as count FROM user');
        console.log(`👤 Total Users: ${userCount[0].count}`);

        // Total devices
        const [deviceCount] = await pool.query('SELECT COUNT(*) as count FROM device');
        console.log(`📱 Total Devices: ${deviceCount[0].count}`);

        // Users per device
        const [usersPerDevice] = await pool.query(`
            SELECT d.device_id, d.serial_number, COUNT(u.user_id) as user_count
            FROM device d
            LEFT JOIN user u ON d.device_id = u.device_id
            GROUP BY d.device_id, d.serial_number
            ORDER BY user_count DESC, d.device_id
        `);

        console.log('\n=== DEVICE ASSIGNMENTS ===\n');
        let devicesWithUsers = 0;
        let devicesWithoutUsers = 0;
        
        usersPerDevice.forEach(row => {
            if (row.user_count > 0) {
                console.log(`✅ Device ${row.device_id} (${row.serial_number}): ${row.user_count} user(s)`);
                devicesWithUsers++;
            } else {
                console.log(`❌ Device ${row.device_id} (${row.serial_number}): NO USERS`);
                devicesWithoutUsers++;
            }
        });

        console.log(`\n📊 Summary:`);
        console.log(`   - Devices with users: ${devicesWithUsers}`);
        console.log(`   - Devices WITHOUT users: ${devicesWithoutUsers}`);

        // Show all users and their assigned devices
        console.log('\n=== ALL USERS ===\n');
        const [users] = await pool.query(`
            SELECT u.user_id, u.email, u.first_name, u.last_name, u.device_id, d.serial_number
            FROM user u
            LEFT JOIN device d ON u.device_id = d.device_id
            ORDER BY u.device_id, u.user_id
        `);

        users.forEach(user => {
            const deviceInfo = user.device_id ? `Device ${user.device_id} (${user.serial_number})` : 'NO DEVICE';
            console.log(`User ${user.user_id}: ${user.email} - ${user.first_name} ${user.last_name} → ${deviceInfo}`);
        });

        // Check data distribution - which device_id has the most data
        console.log('\n=== DATA BY DEVICE ===\n');
        const [dataByDevice] = await pool.query(`
            SELECT 
                device_id,
                (SELECT COUNT(*) FROM activity_log WHERE device_id = d.device_id) as activity_count,
                (SELECT COUNT(*) FROM location_log WHERE device_id = d.device_id) as location_count,
                (SELECT COUNT(*) FROM water_detector_status WHERE device_id = d.device_id) as water_count
            FROM (SELECT DISTINCT device_id FROM activity_log UNION SELECT DISTINCT device_id FROM location_log UNION SELECT DISTINCT device_id FROM water_detector_status) d
            ORDER BY device_id
        `);

        console.log('Device | Activity | Location | Water');
        console.log('-------|----------|----------|-------');
        dataByDevice.forEach(row => {
            const hasUsers = usersPerDevice.find(u => u.device_id === row.device_id)?.user_count > 0;
            const marker = hasUsers ? '✅' : '❌';
            console.log(`${marker} ${row.device_id.toString().padEnd(6)} | ${row.activity_count.toString().padEnd(8)} | ${row.location_count.toString().padEnd(8)} | ${row.water_count}`);
        });

        await pool.end();
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

checkUsersDevices();
