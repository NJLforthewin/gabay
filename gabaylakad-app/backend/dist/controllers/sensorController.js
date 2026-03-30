"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSensorLogs = exports.getSensorData = void 0;
const db_1 = require("../utils/db");
// Existing endpoint (mocked)
const getSensorData = async (req, res) => {
    // ...existing code...
};
exports.getSensorData = getSensorData;
// New: Sensor log filtering endpoint
const getSensorLogs = async (req, res) => {
    // Query params: startDate, endDate, deviceId, sensorType
    const { startDate, endDate, deviceId, sensorType } = req.query;
    let queryStr = 'SELECT * FROM sensor_log WHERE 1=1';
    const params = [];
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
        const result = await (0, db_1.query)(queryStr, params);
        const rows = result[0];
        res.json({ success: true, data: rows });
    }
    catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch sensor logs', error });
    }
};
exports.getSensorLogs = getSensorLogs;
