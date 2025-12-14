#!/usr/bin/env node

async function testHealthOnly() {
    console.log('╔════════════════════════════════════╗');
    console.log('║ ADMIN BACKEND TEST (Port 5001)     ║');
    console.log('╚════════════════════════════════════╝\n');

    try {
        console.log('🔍 Testing health endpoint on port 5001...');
        const healthResp = await fetch('http://localhost:5001/health');
        
        if (!healthResp.ok) {
            console.log('❌ Health check returned status:', healthResp.status);
            const text = await healthResp.text();
            console.log('Response:', text);
            return;
        }

        const health = await healthResp.json();
        console.log('✓ Server is running!');
        console.log('  Message:', health.message);
        console.log('  Timestamp:', health.timestamp);
        console.log('');

        console.log('════════════════════════════════════');
        console.log('✓ Admin backend is LIVE on port 5001');
        console.log('════════════════════════════════════');

    } catch (error) {
        console.error('❌ Connection failed:', error.message);
        console.error('Make sure the server is running: npm start');
    }
}

testHealthOnly();
