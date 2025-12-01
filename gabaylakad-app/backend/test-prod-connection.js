const mysql = require('mysql2');
const net = require('net');

console.log('Testing connection to production database...\n');

// Test 1: TCP Socket Connection
console.log('1. Testing TCP socket connection to 153.92.15.31:3306...');
const socket = new net.Socket();
const timeout = 10000; // 10 seconds

socket.setTimeout(timeout);
socket.once('connect', () => {
    console.log('✅ TCP connection successful!\n');
    socket.destroy();
    testMySQLConnection();
});

socket.once('timeout', () => {
    console.log('❌ TCP connection timeout after', timeout, 'ms\n');
    socket.destroy();
});

socket.once('error', (err) => {
    console.log('❌ TCP connection error:', err.code, '-', err.message, '\n');
    socket.destroy();
});

socket.connect(3306, '153.92.15.31');

function testMySQLConnection() {
    console.log('2. Testing MySQL authentication...');
    const connection = mysql.createConnection({
        host: '153.92.15.31',
        user: 'u875409848_sancija',
        password: 'F7p|CEkY*bgh',
        database: 'u875409848_sancija',
        port: 3306,
        connectTimeout: 10000
    });

    connection.connect((err) => {
        if (err) {
            console.log('❌ MySQL connection error:', err.code, '-', err.message);
            return;
        }
        console.log('✅ MySQL authentication successful!\n');

        console.log('3. Testing database query...');
        connection.query('SELECT VERSION()', (err, results) => {
            if (err) {
                console.log('❌ Query error:', err.message);
                connection.end();
                return;
            }
            console.log('✅ Query successful!\n');
            console.log('Database version:', results[0]);
            
            console.log('\n✅ ALL TESTS PASSED - Database is reachable from your machine!');
            console.log('The issue is likely that Render cannot reach the database, not your local connection.');
            connection.end();
        });
    });
}
