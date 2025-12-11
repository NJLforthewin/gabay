import { Pool } from 'mysql2/promise';
import { query as dbQuery } from './db';

/**
 * Battery Smart Filter - Deadband approach
 * Save only if:
 *   - First reading ever, OR
 *   - Battery level changed by >= 1%, OR
 *   - 60 minutes have passed (heartbeat)
 */
export const shouldSaveBattery = async (
  deviceId: number,
  currentLevel: number
): Promise<{ shouldSave: boolean; reason: string; lastLevel: number | null }> => {
  try {
    const [lastRows]: [any[], any] = await dbQuery(
      `SELECT battery_level, timestamp FROM battery_status 
       WHERE device_id = ? 
       ORDER BY timestamp DESC LIMIT 1`,
      [deviceId]
    );

    if (!lastRows || lastRows.length === 0) {
      return { shouldSave: true, reason: 'First battery reading', lastLevel: null };
    }

    const lastLevel = parseFloat(lastRows[0].battery_level);
    const lastTime = new Date(lastRows[0].timestamp).getTime();
    const now = new Date().getTime();
    const minutesSince = (now - lastTime) / 1000 / 60;

    // Rule 1: Level changed by >= 1%
    const levelChanged = Math.abs(currentLevel - lastLevel) >= 1;
    if (levelChanged) {
      return {
        shouldSave: true,
        reason: `Battery changed: ${lastLevel}% → ${currentLevel}%`,
        lastLevel
      };
    }

    // Rule 2: Heartbeat (60 minutes)
    const heartbeatTime = minutesSince >= 60;
    if (heartbeatTime) {
      return {
        shouldSave: true,
        reason: `Heartbeat: ${minutesSince.toFixed(0)} minutes since last save`,
        lastLevel
      };
    }

    // Default: Don't save
    return {
      shouldSave: false,
      reason: `No change and heartbeat pending (${(60 - minutesSince).toFixed(0)}min remaining)`,
      lastLevel
    };
  } catch (error) {
    console.error('[shouldSaveBattery Error]', error);
    // Fail gracefully - save the battery if filter breaks
    return { shouldSave: true, reason: 'Filter error - saving as fallback', lastLevel: null };
  }
};

/**
 * Water/Reflector Smart Filter - State change approach
 * Save only if:
 *   - First reading ever, OR
 *   - Status changed (0→1 or 1→0)
 */
export const shouldSaveWaterStatus = async (
  deviceId: number,
  currentStatus: number
): Promise<{ shouldSave: boolean; reason: string; lastStatus: number | null }> => {
  try {
    const [lastRows]: [any[], any] = await dbQuery(
      `SELECT detected FROM water_detector_status 
       WHERE device_id = ? 
       ORDER BY timestamp DESC LIMIT 1`,
      [deviceId]
    );

    if (!lastRows || lastRows.length === 0) {
      return { shouldSave: true, reason: 'First water reading', lastStatus: null };
    }

    // Normalize both values to 0 or 1 for comparison
    const lastStatus = lastRows[0].detected == 1 ? 1 : 0;
    const normalizedCurrent = currentStatus == 1 ? 1 : 0;

    if (lastStatus !== normalizedCurrent) {
      const statusChange = lastStatus === 1 ? 'Wet→Dry' : 'Dry→Wet';
      return {
        shouldSave: true,
        reason: `State changed: ${statusChange}`,
        lastStatus
      };
    }

    return {
      shouldSave: false,
      reason: `Same state as before (${normalizedCurrent === 1 ? 'Wet' : 'Dry'})`,
      lastStatus
    };
  } catch (error) {
    console.error('[shouldSaveWaterStatus Error]', error);
    // Fail gracefully - save the water status if filter breaks
    return { shouldSave: true, reason: 'Filter error - saving as fallback', lastStatus: null };
  }
};

/**
 * Activity Smart Filter - Debounce approach
 * Skip if:
 *   - Same event_type happened within last 2 seconds
 * Save if:
 *   - First event ever, OR
 *   - Different event_type, OR
 *   - 2+ seconds have passed since last same event
 * NOTE: Checks correct table based on event type (activity_log for user movement, sensor_log for sensors)
 */
export const shouldSaveActivity = async (
  deviceId: number,
  eventType: string
): Promise<{ shouldSave: boolean; reason: string; lastEventTime: Date | null }> => {
  const DEBOUNCE_SECONDS = 2;
  const sensorEventTypes = ['obstacle', 'vibration', 'button_press', 'gsm_status', 'water_detected', 'dark_detected', 'light_detected'];
  const isUserMovement = !sensorEventTypes.includes(eventType);

  try {
    // Determine which table to query based on event type
    const table = isUserMovement ? 'activity_log' : 'sensor_log';
    const typeColumn = isUserMovement ? 'event_type' : 'sensor_type';
    
    const [lastRows]: [any[], any] = await dbQuery(
      `SELECT ${typeColumn} as event_type, timestamp FROM ${table} 
       WHERE device_id = ? 
       ORDER BY timestamp DESC LIMIT 1`,
      [deviceId]
    );

    if (!lastRows || lastRows.length === 0) {
      return { shouldSave: true, reason: 'First activity event', lastEventTime: null };
    }

    const lastEvent = lastRows[0].event_type;
    const lastTime = new Date(lastRows[0].timestamp).getTime();
    const now = new Date().getTime();
    const secondsSince = (now - lastTime) / 1000;

    // Rule: If same event type happened < 2 seconds ago, debounce it
    if (lastEvent === eventType && secondsSince < DEBOUNCE_SECONDS) {
      return {
        shouldSave: false,
        reason: `Debounced duplicate (${secondsSince.toFixed(2)}s since last ${eventType})`,
        lastEventTime: new Date(lastTime)
      };
    }

    return {
      shouldSave: true,
      reason: `New activity (${secondsSince.toFixed(1)}s since last event)`,
      lastEventTime: new Date(lastTime)
    };
  } catch (error) {
    console.error('[shouldSaveActivity Error]', error);
    // Fail gracefully - save the activity if filter breaks
    return { shouldSave: true, reason: 'Filter error - saving as fallback', lastEventTime: null };
  }
};
