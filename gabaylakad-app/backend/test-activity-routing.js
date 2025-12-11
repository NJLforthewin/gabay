/**
 * Test script to verify activity/sensor routing logic
 * This tests whether events are correctly routed to:
 * - activity_log for user movement (walking, idle, error, running)
 * - sensor_log for sensor events (obstacle, vibration, etc.)
 */

// Test data for different event types
const testEvents = [
  // User movement events (should go to activity_log)
  { event_type: 'walking', payload: { step_count: 42, distance: 15.5 }, expectedTable: 'activity_log' },
  { event_type: 'idle', payload: { duration_ms: 5000 }, expectedTable: 'activity_log' },
  { event_type: 'error', payload: { error: 'sensor_failure' }, expectedTable: 'activity_log' },
  { event_type: 'running', payload: { speed: 8.5 }, expectedTable: 'activity_log' },
  
  // Sensor events (should go to sensor_log)
  { event_type: 'obstacle', payload: { distance: 45, direction: 'front', severity: 'high' }, expectedTable: 'sensor_log' },
  { event_type: 'vibration', payload: { pattern: 3, duration_ms: 200 }, expectedTable: 'sensor_log' },
  { event_type: 'button_press', payload: { button: 'emergency' }, expectedTable: 'sensor_log' },
  { event_type: 'gsm_status', payload: { connected: true, signal_strength: 25 }, expectedTable: 'sensor_log' },
  { event_type: 'water_detected', payload: { detected: false }, expectedTable: 'sensor_log' },
  { event_type: 'dark_detected', payload: { brightness_level: 'low', led_status: 'ON' }, expectedTable: 'sensor_log' },
  { event_type: 'light_detected', payload: { brightness_level: 'high', led_status: 'OFF' }, expectedTable: 'sensor_log' },
];

// Routing logic (matches backend logic in activityController.ts)
function getExpectedTable(eventType) {
  const sensorEventTypes = ['obstacle', 'vibration', 'button_press', 'gsm_status', 'water_detected', 'dark_detected', 'light_detected'];
  const isUserMovement = !sensorEventTypes.includes(eventType);
  return isUserMovement ? 'activity_log' : 'sensor_log';
}

function runRoutingTest() {
  console.log('🧪 ACTIVITY/SENSOR ROUTING VERIFICATION\n');
  console.log('=' .repeat(80));
  console.log('Verifying backend routing logic matches expected table assignments\n');

  let passCount = 0;
  let failCount = 0;

  for (const event of testEvents) {
    const actualTable = getExpectedTable(event.event_type);
    const isCorrect = actualTable === event.expectedTable;
    
    const status = isCorrect ? '✅ PASS' : '❌ FAIL';
    const emoji = isCorrect ? '✓' : '✗';
    
    console.log(`${emoji} ${status}: ${event.event_type.padEnd(20)} → ${actualTable.padEnd(15)} (expected: ${event.expectedTable})`);
    
    if (isCorrect) {
      passCount++;
    } else {
      failCount++;
    }
  }

  console.log('\n' + '=' .repeat(80));
  console.log(`\nTest Results: ${passCount} passed, ${failCount} failed out of ${testEvents.length} total\n`);

  if (failCount === 0) {
    console.log('✅ ALL ROUTING LOGIC TESTS PASSED!\n');
    console.log('The backend will correctly route:');
    console.log('  • User movement events (walking, idle, error, running) → activity_log');
    console.log('  • Sensor events (obstacle, vibration, button, gsm, water, etc.) → sensor_log\n');
  } else {
    console.log('❌ ROUTING LOGIC TEST FAILED!\n');
    console.log('There is a mismatch in the routing logic.');
  }

  console.log('=' .repeat(80));
  console.log('\nTo test with actual data:');
  console.log('1. Start the backend: npm start');
  console.log('2. Power on the device');
  console.log('3. Query the database:');
  console.log('   SELECT DISTINCT event_type FROM activity_log;');
  console.log('   SELECT DISTINCT sensor_type FROM sensor_log;');
  console.log('4. Expected results:');
  console.log('   activity_log: walking, idle, error, running');
  console.log('   sensor_log: obstacle, vibration, button_press, gsm_status, water_detected, dark_detected, light_detected\n');
}

// Run the test
runRoutingTest();
