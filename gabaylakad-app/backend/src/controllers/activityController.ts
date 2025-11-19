import { Request, Response } from 'express';
import pool from '../../db/db';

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
