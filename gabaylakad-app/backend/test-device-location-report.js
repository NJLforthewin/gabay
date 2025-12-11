/**
 * TEST SCRIPT: Device Location Reporting
 * 
 * This script tests the new device location endpoint
 * Devices can use POST /api/devices/location/report to send location data
 */

const http = require('http');
const https = require('https');

// Configuration
const API_URL = process.env.API_URL || 'http://localhost:5000';
const DEVICE_ID = 118;
const SERIAL_NUMBER = 'GL050';

// Sample coordinates (Manila area)
const locations = [
  { lat: 14.5995, lng: 121.0437, name: 'Manila' },
  { lat: 14.6091, lng: 121.0223, name: 'Quiapo' },
  { lat: 14.5994, lng: 121.0474, name: 'Santa Cruz' },
  { lat: 14.6126, lng: 121.0260, name: 'San Nicolas' },
  { lat: 14.5898, lng: 121.0511, name: 'Malate' }
];

function reportDeviceLocation(latitude, longitude, description) {
  return new Promise((resolve, reject) => {
    const url = new URL(`${API_URL}/api/devices/location/report`);
    const isHttps = url.protocol === 'https:';
    const client = isHttps ? https : http;

    const payload = {
      device_id: DEVICE_ID,
      serial_number: SERIAL_NUMBER,
      latitude,
      longitude,
      altitude: 20,
      speed: 5.5,
      heading: 45,
      accuracy: 10.5,
      signal_strength: -65,
      timestamp: new Date().toISOString()
    };

    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(JSON.stringify(payload))
      }
    };

    const req = client.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        console.log(`\n📍 ${description}:`);
        console.log(`  Coordinates: ${latitude}, ${longitude}`);
        console.log(`  Status: ${res.statusCode}`);
        
        try {
          const response = JSON.parse(data);
          console.log(`  Response:`, response);
          resolve(response);
        } catch (e) {
          console.log(`  Raw Response:`, data);
          resolve(data);
        }
      });
    });

    req.on('error', (error) => {
      console.error(`\n❌ Error reporting location for ${description}:`, error.message);
      reject(error);
    });

    req.write(JSON.stringify(payload));
    req.end();
  });
}

async function testLocationReporting() {
  console.log('🚀 Testing Device Location Reporting\n');
  console.log(`API URL: ${API_URL}`);
  console.log(`Device ID: ${DEVICE_ID}`);
  console.log(`Serial Number: ${SERIAL_NUMBER}\n`);
  console.log('='.repeat(60));

  try {
    // Test 1: Send a single location
    await reportDeviceLocation(14.5995, 121.0437, 'Test Location 1 - Manila');
    
    // Test 2: Send multiple locations
    console.log('\n' + '='.repeat(60));
    console.log('Sending multiple locations...\n');
    
    for (const loc of locations) {
      await reportDeviceLocation(loc.lat, loc.lng, loc.name);
      // Wait 1 second between requests
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    console.log('\n' + '='.repeat(60));
    console.log('\n✅ Device location reporting test completed!\n');
    console.log('Next steps:');
    console.log('1. Check the dashboard to see if locations appear');
    console.log('2. Query the database: SELECT * FROM location_log WHERE device_id = 118 ORDER BY timestamp DESC LIMIT 10;');
    console.log('3. Check the frontend for updated location data\n');

  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    process.exit(1);
  }
}

// Run the test
testLocationReporting();
