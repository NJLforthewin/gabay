import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { query as dbQuery } from '../utils/db';
import { ResultSetHeader } from 'mysql2';
import { shouldSaveActivity } from '../utils/smartFilters';
import { saveNightReflectorEvent } from './reflectorController';

/**
 * Helper function to update device_status table based on sensor events
 * This keeps real-time status synchronized with latest sensor readings
 */
async function updateDeviceStatus(
  device_id: number,
  event_type: string,
  payload: any
) {
  try {
    let updateFields: any = {};

    switch (event_type) {
      case 'obstacle':
        // Calculate severity based on distance (in cm)
        const distance = payload?.distance ?? 0;
        let severity = 'normal';
        if (distance < 20) severity = 'critical';
        else if (distance < 50) severity = 'high';
        else if (distance < 100) severity = 'medium';

        updateFields = {
          obstacle_distance: distance,
          obstacle_severity: severity,
          updated_at: new Date()
        };
        break;

      case 'button_press':
        updateFields = {
          button_action: payload?.button ?? null,
          updated_at: new Date()
        };
        break;

      case 'vibration':
        updateFields = {
          vibration_pattern: payload?.pattern ?? null,
          vibration_duration: payload?.duration_ms ?? null,
          updated_at: new Date()
        };
        break;

      case 'gsm_status':
        updateFields = {
          gsm_connected: payload?.connected ? 1 : 0,
          gsm_signal_strength: payload?.signal_strength ?? null,
          updated_at: new Date()
        };
        break;

      case 'water_detected':
        updateFields = {
          water_detected: payload?.detected ? 1 : 0,
          water_sensor_value: payload?.sensor_value ?? null,
          updated_at: new Date()
        };
        break;

      default:
        return; // No status update for other event types
    }

    if (Object.keys(updateFields).length > 0) {
      // Use INSERT ... ON DUPLICATE KEY UPDATE to handle new devices
      const setClause = Object.keys(updateFields)
        .map(key => `${key} = ?`)
        .join(', ');
      const values = Object.values(updateFields);

      await dbQuery(
        `INSERT INTO device_status (device_id, ${Object.keys(updateFields).join(', ')})
         VALUES (?, ${Object.keys(updateFields).map(() => '?').join(', ')})
         ON DUPLICATE KEY UPDATE ${setClause}`,
        [device_id, ...values, ...values]
      );

      console.log(`✅ Device status updated for device ${device_id}:`, updateFields);
    }
  } catch (error) {
    console.error(`⚠️ Failed to update device status for device ${device_id}:`, error);
    // Don't throw - this shouldn't block activity logging
  }
}


export const getActivityLogs = async (req: AuthRequest, res: Response) => {
    console.log('==============================');
    console.log('[ACTIVITY ENDPOINT HIT]', {
      time: new Date().toISOString(),
      method: req.method,
      url: req.originalUrl,
      query: req.query,
      user: req.user || null
    });
    
    try {
        const { startDate, endDate, deviceId, serial_number, eventType } = req.query;
        
        // Get device_id from authenticated user if not provided
        let device_id = deviceId;
        if (!device_id && req.user) {
            device_id = req.user.device_id;
        }
        
        let queryStr = 'SELECT al.* FROM activity_log al';
        const params: any[] = [];
        
        if (serial_number) {
            queryStr += ' JOIN device d ON al.device_id = d.device_id WHERE d.serial_number = ?';
            params.push(serial_number);
        } else if (device_id) {
            queryStr += ' WHERE al.device_id = ?';
            params.push(device_id);
        } else {
            // No device specified, return empty
            return res.json({ success: true, data: [] });
        }
        
        if (eventType) {
            queryStr += ' AND al.event_type = ?';
            params.push(eventType);
        }
        
        if (startDate && endDate) {
            queryStr += ' AND DATE(al.timestamp) BETWEEN ? AND ?';
            params.push(startDate, endDate);
        }
        
        queryStr += ' ORDER BY al.timestamp DESC LIMIT 100';
        
        console.log('[ACTIVITY SQL]', { queryStr, params });
        const [rows]: [any[], any] = await dbQuery(queryStr, params);
        console.log('[ACTIVITY RESULT]', { rowCount: rows.length });
        
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!');
        console.error('[getActivityLogs ERROR]', {
          error,
          queryParams: req.query,
          time: new Date().toISOString()
        });
        console.error('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!');
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch activity logs', 
            error: (error && typeof error === 'object' && 'message' in error) ? (error as any).message : String(error) 
        });
    }
    console.log('==============================');
};

export const createActivityLog = async (req: AuthRequest, res: Response) => {
    try {
        const { device_id, event_type, payload } = req.body;

        if (!device_id || !event_type) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: device_id, event_type'
            });
        }

        // ❌ REJECT night reflector events from activity_log
        // Night reflector events (dark_detected, light_detected) are handled by reflectorController
        if (event_type === 'dark_detected' || event_type === 'light_detected') {
            // Delegate to reflectorController to save to night_reflector_status table
            const saved = await saveNightReflectorEvent(device_id, event_type, payload);
            
            return res.status(201).json({
                success: true,
                message: saved ? 'Night reflector event stored' : 'Night reflector event received (storage failed)',
                event_type,
                device_id
            });
        }

        const [deviceRows] = await dbQuery(
            'SELECT serial_number FROM device WHERE device_id = ?',
            [device_id]
        );
        const deviceRowsArray = Array.isArray(deviceRows) ? deviceRows : [];
        const serial_number = Array.isArray(deviceRowsArray) && deviceRowsArray.length > 0 ? deviceRowsArray[0].serial_number : null;

        // ✅ SMART FILTER: Debounce duplicate events
        const { shouldSave, reason, lastEventTime } = await shouldSaveActivity(
            device_id,
            event_type
        );

        console.log('[Activity Smart Filter]', {
            device_id,
            event_type,
            shouldSave,
            reason,
            lastEventTime
        });

        // ✅ ALWAYS emit socket event (real-time dashboard needs to know)
        const io = req.app.get('io');
        
        let parsedPayload = {};
        try {
            parsedPayload = typeof payload === 'string' ? JSON.parse(payload) : (payload || {});
        } catch (e) {
            parsedPayload = {};
        }

        if (io) {
            io.emit('sensor_log', {
                id: undefined,
                device_id,
                serial_number: serial_number || null,
                event_type,
                details: JSON.stringify(parsedPayload),
                timestamp: new Date().toISOString()
            });
            console.log(`📡 Activity event emitted for device ${device_id}, type: ${event_type}`);
        }

        // ✅ CONDITIONALLY save to database
        let activityId = null;
        if (shouldSave) {
            const [result] = await dbQuery(
                `INSERT INTO activity_log (device_id, event_type, payload, timestamp) VALUES (?, ?, ?, ?)`,
                [device_id, event_type, typeof payload === 'string' ? payload : JSON.stringify(payload || {}), new Date()]
            );
            activityId = (result as ResultSetHeader).insertId;
            console.log(`✅ Activity saved: device ${device_id}, event: ${event_type}`);
            
            // ✅ UPDATE DEVICE STATUS with sensor data for real-time tracking
            await updateDeviceStatus(device_id, event_type, parsedPayload);
        } else {
            console.log(`⏩ Activity skipped (debounced): ${reason}`);
        }

        res.status(201).json({
            success: true,
            message: shouldSave ? 'Activity logged' : 'Activity received (not logged - debounced)',
            id: activityId,
            device_id,
            serial_number: serial_number || null,
            event_type,
            payload: parsedPayload,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('[createActivityLog ERROR]', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create activity log',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};

