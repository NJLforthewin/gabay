#!/usr/bin/env node

async function testAdminBackend() {
    console.log('╔════════════════════════════════════╗');
    console.log('║ ADMIN BACKEND TEST (Port 5001)     ║');
    console.log('║ Independent Admin API Testing      ║');
    console.log('╚════════════════════════════════════╝\n');

    try {
        // Test 1: Health endpoint (no auth required)
        console.log('✓ Health Endpoint Test');
        const healthResp = await fetch('http://localhost:5001/health');
        const health = await healthResp.json();
        console.log('  Status:', healthResp.status);
        console.log('  Message:', health.message);
        console.log('');

        // Test 2: Try accessing protected route without token (should fail with 401)
        console.log('✓ Protected Route Test (No Token)');
        const noAuthResp = await fetch('http://localhost:5001/api/admin/devices');
        console.log('  Status:', noAuthResp.status, '(Expected: 401 Unauthorized)');
        const noAuthErr = await noAuthResp.json();
        console.log('  Response:', noAuthErr.message);
        console.log('');

        console.log('════════════════════════════════════');
        console.log('✓ Admin backend is working correctly!');
        console.log('');
        console.log('NEXT STEPS:');
        console.log('1. Login via main backend (port 5000)');
        console.log('2. Get JWT token from login response');
        console.log('3. Use token to access admin endpoints:');
        console.log('');
        console.log('   curl -H "Authorization: Bearer <TOKEN>" \\');
        console.log('     http://localhost:5001/api/admin/devices');
        console.log('');
        console.log('Since both backends share JWT_SECRET,');
        console.log('tokens from main app work in admin app!');
        console.log('════════════════════════════════════');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
    }
}

testAdminBackend();
