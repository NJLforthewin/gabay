import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../../db/db';
import { ResultSetHeader } from 'mysql2';
import { shouldSaveActivity } from '../utils/smartFilters';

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
        const [rows]: [any[], any] = await pool.query(queryStr, params);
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

        const [deviceRows]: [any[], any] = await pool.query(
            'SELECT serial_number FROM device WHERE device_id = ?',
            [device_id]
        );
        const serial_number = deviceRows && deviceRows.length > 0 ? deviceRows[0].serial_number : null;

        // ✅ SMART FILTER: Debounce duplicate events
        const { shouldSave, reason, lastEventTime } = await shouldSaveActivity(
            device_id,
            event_type,
            pool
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
        if (io) {
            let parsedPayload = {};
            try {
                parsedPayload = typeof payload === 'string' ? JSON.parse(payload) : (payload || {});
            } catch (e) {
                parsedPayload = {};
            }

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
            const activityData = {
                device_id,
                serial_number: serial_number || null,
                event_type,
                payload: typeof payload === 'string' ? payload : JSON.stringify(payload || {}),
                timestamp: new Date()
            };

            const [result] = await pool.query('INSERT INTO activity_log SET ?', [activityData]);
            activityId = (result as ResultSetHeader).insertId;
            console.log(`✅ Activity saved: device ${device_id}, event: ${event_type}`);
        } else {
            console.log(`⏩ Activity skipped (debounced): ${reason}`);
        }

        let parsedPayload = {};
        try {
            parsedPayload = typeof payload === 'string' ? JSON.parse(payload) : (payload || {});
        } catch (e) {
            parsedPayload = {};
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

