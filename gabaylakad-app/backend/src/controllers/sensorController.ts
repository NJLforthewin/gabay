import { Request, Response } from 'express';

// Existing endpoint (mocked)
export const getSensorData = async (req: Request, res: Response) => {
    // ...existing code...
};

// New: Sensor log filtering endpoint
export const getSensorLogs = async (req: Request, res: Response) => {
    // Query params: startDate, endDate, deviceId, eventType
    const { startDate, endDate, deviceId, eventType } = req.query;
    const pool = require('../../db/db').default;
    let queryStr = 'SELECT * FROM sensor_log WHERE 1=1';
    const params: any[] = [];
    if (deviceId) {
        queryStr += ' AND device_id = ?';
        params.push(deviceId);
    }
    if (eventType) {
        queryStr += ' AND event_type = ?';
        params.push(eventType);
    }
    if (startDate && endDate) {
        queryStr += ' AND timestamp BETWEEN ? AND ?';
        params.push(startDate, endDate);
    }
    queryStr += ' ORDER BY timestamp DESC LIMIT 100';
    try {
        const [rows]: [any[], any] = await pool.query(queryStr, params);
        res.json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch sensor logs', error });
    }
};