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

async function resetSensorData() {
    try {
        console.log('\n=== RESETTING SENSOR DATA ===\n');

        // Get count before deletion
        const [countBefore] = await pool.query('SELECT COUNT(*) as count FROM activity_log');
        console.log(`📊 Activity logs before reset: ${countBefore[0].count}`);

        // Delete all activity logs (sensor events like obstacle, button press, vibration, gsm_status)
        console.log('\n🗑️  Deleting all activity logs...');
        const [result] = await pool.query('DELETE FROM activity_log');
        console.log(`✅ Deleted ${result.affectedRows} activity log records`);

        // Get count after deletion
        const [countAfter] = await pool.query('SELECT COUNT(*) as count FROM activity_log');
        console.log(`📊 Activity logs after reset: ${countAfter[0].count}`);

        console.log('\n=== RESET COMPLETE ===\n');
        console.log('✅ All sensor data (obstacles, button press, vibration, GSM status) has been cleared');
        console.log('📍 Location data and water detection data remain unchanged');

        await pool.end();
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

resetSensorData();
