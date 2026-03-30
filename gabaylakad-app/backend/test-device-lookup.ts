import { query } from './src/utils/db';

/**
 * Test script to verify device GL048 exists in database
 */
async function testDeviceLookup() {
  const serial_number = 'GL048';
  
  console.log(`\n🔍 Testing device lookup for: "${serial_number}"\n`);
  
  try {
    // Test 1: Direct query
    console.log(`1️⃣  Running: SELECT device_id FROM device WHERE serial_number = $1`);
    console.log(`   Parameters: ["${serial_number}"]`);
    
    const result = await query('SELECT device_id FROM device WHERE serial_number = $1', [serial_number]);
    console.log(`   Result: ${JSON.stringify(result)}`);
    console.log(`   Rows: ${JSON.stringify(result[0])}`);
    console.log(`   Row count: ${result[0]?.length || 0}`);
    
    if (result[0] && result[0].length > 0) {
      console.log(`   ✅ Device found with ID: ${result[0][0].device_id}`);
    } else {
      console.log(`   ❌ Device NOT found`);
    }
    
    // Test 2: List all devices
    console.log(`\n2️⃣  Listing all devices in database:`);
    const allDevices = await query('SELECT device_id, serial_number, is_active FROM device ORDER BY serial_number');
    console.log(`   Total devices: ${allDevices[0]?.length || 0}`);
    console.log(`   Devices: ${JSON.stringify(allDevices[0], null, 2)}`);
    
    // Test 3: Check uppercase/lowercase variations
    console.log(`\n3️⃣  Testing case variations:`);
    for (const variant of ['GL048', 'gl048', 'Gl048', 'gL048']) {
      const res = await query('SELECT device_id FROM device WHERE serial_number = $1', [variant]);
      const found = res[0] && res[0].length > 0;
      console.log(`   "${variant}": ${found ? '✅ FOUND' : '❌ NOT FOUND'}`);
    }
    
    process.exit(0);
  } catch (err) {
    console.error(`❌ Error: ${err}`);
    process.exit(1);
  }
}

testDeviceLookup();
