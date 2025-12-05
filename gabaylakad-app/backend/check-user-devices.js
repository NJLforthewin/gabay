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
        console.log('\n=== USER DEVICE ASSIGNMENT CHECK ===\n');
        
        // Check all users and their device assignments
        const [users] = await pool.query(`
            SELECT 
                u.user_id, 
                u.email, 
                u.device_id,
                d.serial_number,
                d.device_id as actual_device_id
            FROM user u
            LEFT JOIN device d ON u.device_id = d.device_id
            ORDER BY u.user_id
        `);
        
        console.log('All users:');
        users.forEach((row, idx) => {
            console.log(`${idx + 1}. user_id=${row.user_id}, email=${row.email}`);
            console.log(`   device_id=${row.device_id}, serial=${row.serial_number}, device_exists=${row.actual_device_id ? 'YES' : 'NO'}`);
        });
        
        // Check for orphaned device_ids (device_id set but device doesn't exist)
        console.log('\n=== CHECKING FOR ORPHANED DEVICE_IDs ===\n');
        const [orphaned] = await pool.query(`
            SELECT DISTINCT u.device_id
            FROM user u
            WHERE u.device_id IS NOT NULL
            AND u.device_id NOT IN (SELECT device_id FROM device)
        `);
        
        if (orphaned.length > 0) {
            console.log('⚠️  WARNING: Users with non-existent device_ids:');
            orphaned.forEach(row => {
                console.log(`  - device_id=${row.device_id}`);
            });
        } else {
            console.log('✓ All device_ids are valid');
        }
        
        await pool.end();
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

main();
