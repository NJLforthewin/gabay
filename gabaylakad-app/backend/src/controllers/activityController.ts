import { Request, Response } from 'express';
import pool from '../../db/db';
import { ResultSetHeader } from 'mysql2';

// Activity log filtering endpoint
export const getActivityLogs = async (req: Request, res: Response) => {
    // HIGH-END LOGGING: Log every request and error in detail
    console.log('==============================');
    console.log('[ACTIVITY ENDPOINT HIT]', {
      time: new Date().toISOString(),
      method: req.method,
      url: req.originalUrl,
      query: req.query,
      user: req.user || null
    });
    const { startDate, endDate, deviceId, serial_number, eventType } = req.query;
    let queryStr = 'SELECT al.* FROM activity_log al';
    const params: any[] = [];
    if (serial_number) {
        queryStr += ' JOIN device d ON al.device_id = d.device_id WHERE d.serial_number = ?';
        params.push(serial_number);
    } else {
        queryStr += ' WHERE 1=1';
        if (deviceId) {
            queryStr += ' AND al.device_id = ?';
            params.push(deviceId);
        }
    }
    if (eventType) {
        queryStr += ' AND al.event_type = ?';
        params.push(eventType);
    }
    if (startDate && endDate) {
        queryStr += ' AND al.timestamp BETWEEN ? AND ?';
        params.push(startDate, endDate);
    }
    queryStr += ' ORDER BY al.timestamp DESC LIMIT 100';
    try {
        console.log('[ACTIVITY SQL]', { queryStr, params });
        const [rows]: [any[], any] = await pool.query(queryStr, params);
        console.log('[ACTIVITY RESULT]', { rowCount: rows.length });
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!');
        console.error('[getActivityLogs ERROR]', {
          error,
          queryStr,
          params,
          queryParams: req.query,
          time: new Date().toISOString()
        });
        console.error('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!');
        res.status(500).json({ success: false, message: 'Failed to fetch activity logs', error: (error && typeof error === 'object' && 'message' in error) ? (error as any).message : String(error) });
    }
    console.log('==============================');
};

// Create activity log and emit real-time event
export const createActivityLog = async (req: Request, res: Response) => {
    try {
        const { device_id, event_type, payload } = req.body;

        if (!device_id || !event_type) {
            return res.status(400).json({ success: false, message: 'Missing required fields: device_id, event_type' });
        }

        // Get device serial number
        const [deviceRows]: [any[], any] = await pool.query('SELECT serial_number FROM device WHERE device_id = ?', [device_id]);
        const serial_number = deviceRows && deviceRows.length > 0 ? deviceRows[0].serial_number : null;

        // Insert activity log
        const activityData = {
            device_id,
            serial_number: serial_number || null,
            event_type,
            payload: typeof payload === 'string' ? payload : JSON.stringify(payload || {}),
            timestamp: new Date()
        };

        const [result] = await pool.query('INSERT INTO activity_log SET ?', [activityData]);
        const insertResult = result as ResultSetHeader;

        const activityId = insertResult.insertId;

        // Parse payload for response
        let parsedPayload = {};
        try {
            parsedPayload = activityData.payload ? JSON.parse(activityData.payload) : {};
        } catch (e) {
            parsedPayload = {};
        }

        // Emit real-time sensor/activity event via socket
        const io = req.app.get('io');
        if (io) {
            io.emit('sensor_log', {
                id: activityId,
                device_id,
                serial_number: serial_number || null,
                event_type,
                details: JSON.stringify(parsedPayload),
                timestamp: activityData.timestamp.toISOString()
            });
            console.log(`📊 Emitting sensor_log for device ${device_id}, type: ${event_type}`);
        }

        res.status(201).json({
            success: true,
            id: activityId,
            device_id,
            serial_number: serial_number || null,
            event_type,
            payload: parsedPayload,
            timestamp: activityData.timestamp.toISOString()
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

