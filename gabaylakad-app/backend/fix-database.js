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
        console.log('\n=== FIXING DATABASE ===\n');
        
        // Step 1: Remove duplicate user on GL001 (keep the first one)
        console.log('Step 1: Removing duplicate user on GL001...');
        const [usersOnGL001] = await pool.query(`
            SELECT user_id, email FROM user WHERE device_id = 62 ORDER BY user_id
        `);
        
        if (usersOnGL001.length > 1) {
            const userToDelete = usersOnGL001[1]; // Keep first, delete second
            console.log(`  Removing user_id=${userToDelete.user_id} (${userToDelete.email})`);
            await pool.query('DELETE FROM user WHERE user_id = ?', [userToDelete.user_id]);
            console.log('  ✓ Deleted');
        }
        
        // Step 2: Delete all unassigned devices except the 50 GL00X ones
        console.log('\nStep 2: Cleaning up malformed/duplicate devices...');
        const [malformedDevices] = await pool.query(`
            SELECT device_id, serial_number FROM device 
            WHERE serial_number NOT LIKE 'GL%' OR serial_number NOT LIKE 'GL0__'
            ORDER BY device_id
        `);
        
        if (malformedDevices.length > 0) {
            console.log(`  Found ${malformedDevices.length} malformed devices`);
            // Delete in small batches
            for (let i = 0; i < malformedDevices.length; i += 10) {
                const batch = malformedDevices.slice(i, i + 10);
                const ids = batch.map(d => d.device_id);
                await pool.query(`DELETE FROM device WHERE device_id IN (${ids.join(',')})`);
            }
            console.log('  ✓ Deleted malformed devices');
        }
        
        // Step 3: Get count of GL00X devices
        const [glDevices] = await pool.query(`
            SELECT COUNT(*) as count FROM device WHERE serial_number LIKE 'GL0%'
        `);
        console.log(`\nStep 3: GL0XX devices in database: ${glDevices[0].count}`);
        
        // Step 4: Add unique constraint on serial_number
        console.log('\nStep 4: Adding UNIQUE constraint on serial_number...');
        try {
            await pool.query(`
                ALTER TABLE device ADD UNIQUE KEY unique_serial (serial_number)
            `);
            console.log('  ✓ Constraint added');
        } catch (err) {
            if (err.code === 'ER_DUP_KEYNAME') {
                console.log('  ℹ Constraint already exists');
            } else {
                throw err;
            }
        }
        
        // Step 5: Verify final state
        console.log('\nStep 5: Final verification...');
        const [finalUsers] = await pool.query(`
            SELECT 
                u.user_id, 
                u.email, 
                d.serial_number
            FROM user u
            LEFT JOIN device d ON u.device_id = d.device_id
        `);
        
        console.log(`  Total users: ${finalUsers.length}`);
        finalUsers.forEach(row => {
            console.log(`    - ${row.email} → ${row.serial_number}`);
        });
        
        const [finalDevices] = await pool.query(`
            SELECT COUNT(*) as count FROM device
        `);
        console.log(`  Total devices: ${finalDevices[0].count}`);
        
        console.log('\n✓ Database cleanup complete!');
        await pool.end();
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

main();
