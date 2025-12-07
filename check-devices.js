const mysql = require('mysql2/promise');

async function checkDevices() {
    const connection = await mysql.createConnection({
        host: '153.92.15.31',
        user: 'u875409848_sancija',
        password: 'F7p|CEkY*bgh',
        database: 'u875409848_sancija'
    });

    try {
        const [rows] = await connection.execute(
            'SELECT COUNT(*) as device_count, MIN(serial_number) as first_device, MAX(serial_number) as last_device FROM device'
        );
        console.log('Device Count:', rows[0]);

        // Also check if all 50 devices exist
        const [deviceList] = await connection.execute(
            'SELECT serial_number FROM device ORDER BY serial_number LIMIT 55'
        );
        console.log('\nDevices in database:');
        deviceList.forEach((d) => {
            console.log(`  - ${d.serial_number}`);
        });

        if (deviceList.length < 50) {
            console.log(`\n⚠️  WARNING: Only ${deviceList.length} devices found. Expected 50.`);
            console.log('Need to seed devices GL001-GL050');
        } else {
            console.log(`\n✅ All 50 devices exist in database`);
        }
    } finally {
        await connection.end();
    }
}

checkDevices().catch(console.error);
