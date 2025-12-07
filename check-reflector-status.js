const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: '153.92.15.31',
    user: 'u875409848_sancija',
    password: 'F7p|CEkY*bgh',
    database: 'u875409848_sancija'
});

(async () => {
    try {
        // Check latest night reflector data
        const [rows] = await pool.query(`
            SELECT device_id, status, timestamp 
            FROM night_reflector_status 
            WHERE device_id = 118
            ORDER BY timestamp DESC 
            LIMIT 5
        `);

        console.log('📊 Latest Night Reflector Data for Device 118:');
        rows.forEach((row, i) => {
            console.log(`${i + 1}. Status: "${row.status}" @ ${row.timestamp}`);
        });

        if (rows.length > 0) {
            const latest = rows[0];
            console.log(`\n✅ Latest: status = "${latest.status}"`);
            console.log(`Should display as: ${latest.status === 'On' ? '🌙 DARK (LED ON)' : '☀️ LIGHT (LED OFF)'}`);
        }

        await pool.end();
    } catch (e) {
        console.error('Error:', e.message);
    }
})();
