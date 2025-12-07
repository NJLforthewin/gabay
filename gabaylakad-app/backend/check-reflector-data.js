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

async function checkReflectorData() {
    try {
        console.log('\n=== NIGHT REFLECTOR DATA CHECK ===\n');

        // Check night_reflector_status table
        const [reflectorData] = await pool.query(`
            SELECT device_id, status, timestamp 
            FROM night_reflector_status 
            WHERE device_id = 118
            ORDER BY timestamp DESC 
            LIMIT 10
        `);

        console.log('📊 Latest Night Reflector Status for Device 118:');
        if (reflectorData.length === 0) {
            console.log('❌ NO DATA in night_reflector_status table');
        } else {
            reflectorData.forEach((row, i) => {
                const timeDiff = Date.now() - new Date(row.timestamp).getTime();
                const minutesOld = Math.floor(timeDiff / 1000 / 60);
                console.log(`${i + 1}. Status: ${row.status} @ ${row.timestamp} (${minutesOld} min ago)`);
            });
        }

        // Check device_status table for reflector info
        console.log('\n📱 Device Status for Device 118:');
        const [deviceStatus] = await pool.query(`
            SELECT * FROM device_status WHERE device_id = 118
        `);

        if (deviceStatus.length === 0) {
            console.log('❌ NO device_status record');
        } else {
            const status = deviceStatus[0];
            console.log(`Last Updated: ${status.updated_at}`);
            console.log(`Fields available: ${Object.keys(status).join(', ')}`);
        }

        // Check if there are ANY reflector updates in last 24 hours
        console.log('\n🔍 Reflector Data in Last 24 Hours:');
        const [last24h] = await pool.query(`
            SELECT COUNT(*) as count FROM night_reflector_status 
            WHERE device_id = 118 AND timestamp >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
        `);
        console.log(`Records: ${last24h[0].count}`);

        // When was the last update?
        const [lastUpdate] = await pool.query(`
            SELECT MAX(timestamp) as last_update FROM night_reflector_status 
            WHERE device_id = 118
        `);
        
        if (lastUpdate[0].last_update) {
            const lastTime = new Date(lastUpdate[0].last_update);
            const now = new Date();
            const hoursOld = (now - lastTime) / 1000 / 60 / 60;
            console.log(`\n⏱️  Last reflector update: ${lastUpdate[0].last_update}`);
            console.log(`   (${hoursOld.toFixed(1)} hours ago)`);
        } else {
            console.log('\n❌ No reflector data found');
        }

        await pool.end();
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

checkReflectorData();
