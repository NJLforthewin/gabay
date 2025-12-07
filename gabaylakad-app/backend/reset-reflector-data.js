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

async function resetReflectorData() {
    try {
        console.log('\n=== RESETTING NIGHT REFLECTOR DATA ===\n');

        // Get count before deletion
        const [countBefore] = await pool.query('SELECT COUNT(*) as count FROM night_reflector_status WHERE device_id = 118');
        console.log(`📊 Night reflector records before reset: ${countBefore[0].count}`);

        // Delete all night reflector data for device 118
        console.log('\n🗑️  Deleting old night reflector data...');
        const [result] = await pool.query('DELETE FROM night_reflector_status WHERE device_id = 118');
        console.log(`✅ Deleted ${result.affectedRows} night reflector records`);

        // Get count after deletion
        const [countAfter] = await pool.query('SELECT COUNT(*) as count FROM night_reflector_status WHERE device_id = 118');
        console.log(`📊 Night reflector records after reset: ${countAfter[0].count}`);

        console.log('\n=== RESET COMPLETE ===\n');
        console.log('✅ All old night reflector data has been cleared');
        console.log('📡 Device will now send fresh light sensor data with correct status mapping');

        await pool.end();
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

resetReflectorData();
