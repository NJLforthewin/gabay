import { Request, Response } from 'express';
import { query } from '../utils/db';

// Existing endpoint (mocked)
export const getSensorData = async (req: Request, res: Response) => {
    // ...existing code...
};

// New: Sensor log filtering endpoint
export const getSensorLogs = async (req: Request, res: Response) => {
    // Query params: startDate, endDate, deviceId, sensorType
    const { startDate, endDate, deviceId, sensorType } = req.query;
    let queryStr = 'SELECT * FROM sensor_log WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;
    
    if (deviceId) {
        queryStr += ` AND device_id = $${paramIndex++}`;
        params.push(deviceId);
    }
    if (sensorType) {
        queryStr += ` AND sensor_type = $${paramIndex++}`;
        params.push(sensorType);
    }
    if (startDate && endDate) {
        queryStr += ` AND timestamp BETWEEN $${paramIndex++} AND $${paramIndex++}`;
        params.push(startDate, endDate);
    }
    queryStr += ' ORDER BY timestamp DESC LIMIT 100';
    try {
        const result = await query(queryStr, params);
        const rows = result[0];
        res.json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch sensor logs', error });
    }
};