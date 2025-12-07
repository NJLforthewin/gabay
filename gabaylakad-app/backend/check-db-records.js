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

async function checkRecords() {
    try {
        console.log('\n=== DATABASE RECORD COUNT ===\n');

        // Check activity_log
        const [activityCount] = await pool.query('SELECT COUNT(*) as count FROM activity_log');
        console.log(`📋 activity_log: ${activityCount[0].count} records`);

        // Check location_log
        const [locationCount] = await pool.query('SELECT COUNT(*) as count FROM location_log');
        console.log(`📍 location_log: ${locationCount[0].count} records`);

        // Check sensor_log
        const [sensorCount] = await pool.query('SELECT COUNT(*) as count FROM sensor_log');
        console.log(`📡 sensor_log: ${sensorCount[0].count} records`);

        // Check water_detector_status
        const [waterCount] = await pool.query('SELECT COUNT(*) as count FROM water_detector_status');
        console.log(`💧 water_detector_status: ${waterCount[0].count} records`);

        console.log('\n=== RECENT RECORDS ===\n');

        // Show last 5 activity logs
        const [recentActivity] = await pool.query(
            'SELECT device_id, event_type, timestamp FROM activity_log ORDER BY timestamp DESC LIMIT 5'
        );
        console.log('📋 Last 5 Activity Logs:');
        recentActivity.forEach(row => {
            console.log(`   - Device ${row.device_id}: ${row.event_type} @ ${row.timestamp}`);
        });

        // Show last 5 location logs
        const [recentLocation] = await pool.query(
            'SELECT device_id, latitude, longitude, timestamp FROM location_log ORDER BY timestamp DESC LIMIT 5'
        );
        console.log('\n📍 Last 5 Location Logs:');
        recentLocation.forEach(row => {
            console.log(`   - Device ${row.device_id}: (${row.latitude}, ${row.longitude}) @ ${row.timestamp}`);
        });

        // Show last 5 sensor logs
        const [recentSensor] = await pool.query(
            'SELECT device_id, timestamp FROM sensor_log ORDER BY timestamp DESC LIMIT 5'
        );
        console.log('\n📡 Last 5 Sensor Logs:');
        if (recentSensor.length === 0) {
            console.log('   (No records)');
        } else {
            recentSensor.forEach(row => {
                console.log(`   - Device ${row.device_id}: @ ${row.timestamp}`);
            });
        }

        // Show last 5 water detections
        const [recentWater] = await pool.query(
            'SELECT device_id, detected, timestamp FROM water_detector_status ORDER BY timestamp DESC LIMIT 5'
        );
        console.log('\n💧 Last 5 Water Detections:');
        recentWater.forEach(row => {
            console.log(`   - Device ${row.device_id}: ${row.detected ? 'DETECTED' : 'CLEAR'} @ ${row.timestamp}`);
        });

        console.log('\n=== DEVICES SENDING DATA ===\n');

        // Check which devices have data
        const [activeDevices] = await pool.query(`
            SELECT DISTINCT device_id 
            FROM (
                SELECT device_id FROM activity_log
                UNION
                SELECT device_id FROM location_log
                UNION
                SELECT device_id FROM sensor_log
                UNION
                SELECT device_id FROM water_detector_status
            ) as combined
            ORDER BY device_id
        `);
        console.log(`Active devices: ${activeDevices.map(d => d.device_id).join(', ')}`);

        await pool.end();
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

checkRecords();
