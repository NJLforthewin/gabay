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
        console.log('\n=== USER TO DEVICE MAPPING ===\n');
        
        // Check all users and their devices
        const [users] = await pool.query(`
            SELECT 
                u.user_id, 
                u.email, 
                u.device_id,
                d.serial_number,
                COUNT(*) OVER (PARTITION BY d.serial_number) as users_with_serial
            FROM user u
            LEFT JOIN device d ON u.device_id = d.device_id
            ORDER BY d.serial_number, u.user_id
        `);
        
        console.log('Users and their devices:');
        users.forEach((row, idx) => {
            console.log(`${idx + 1}. user_id=${row.user_id}, email=${row.email}, device_id=${row.device_id}, serial=${row.serial_number}, users_on_serial=${row.users_with_serial}`);
        });
        
        console.log('\n=== SERIAL NUMBERS WITH MULTIPLE USERS ===\n');
        
        // Find serial numbers assigned to multiple users
        const [duplicates] = await pool.query(`
            SELECT 
                d.serial_number,
                COUNT(u.user_id) as user_count,
                GROUP_CONCAT(u.email) as emails
            FROM device d
            LEFT JOIN user u ON d.device_id = u.device_id
            GROUP BY d.serial_number
            HAVING user_count > 1
        `);
        
        if (duplicates.length > 0) {
            console.log('⚠️  PROBLEM: Multiple users on same serial:');
            duplicates.forEach(row => {
                console.log(`  - Serial ${row.serial_number}: ${row.user_count} users (${row.emails})`);
            });
        } else {
            console.log('✓ Good: Each serial number has at most 1 user');
        }
        
        console.log('\n=== UNASSIGNED DEVICES ===\n');
        
        // Find devices with no users
        const [unassigned] = await pool.query(`
            SELECT d.device_id, d.serial_number
            FROM device d
            LEFT JOIN user u ON d.device_id = u.device_id
            WHERE u.user_id IS NULL
            ORDER BY d.serial_number
        `);
        
        console.log(`Unassigned devices: ${unassigned.length}`);
        unassigned.slice(0, 10).forEach(row => {
            console.log(`  - device_id=${row.device_id}, serial=${row.serial_number}`);
        });
        
        console.log('\n=== DATABASE CONSTRAINTS ===\n');
        
        // Check for unique constraint
        const [constraints] = await pool.query(`
            SELECT CONSTRAINT_NAME, COLUMN_NAME, UNIQUE_CONSTRAINT_NAME
            FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
            WHERE TABLE_NAME = 'device' AND TABLE_SCHEMA = 'u875409848_sancija'
        `);
        
        console.log('Device table constraints:');
        constraints.forEach(row => {
            console.log(`  - ${row.CONSTRAINT_NAME}: ${row.COLUMN_NAME} (UNIQUE: ${row.UNIQUE_CONSTRAINT_NAME || 'NO'})`);
        });
        
        await pool.end();
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

main();
