"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSensorLogs = exports.getSensorData = void 0;
const db_1 = require("../utils/db");
// Existing endpoint (mocked)
const getSensorData = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    // ...existing code...
});
exports.getSensorData = getSensorData;
// New: Sensor log filtering endpoint
const getSensorLogs = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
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
        const result = yield (0, db_1.query)(queryStr, params);
        const rows = result[0];
        res.json({ success: true, data: rows });
    }
    catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch sensor logs', error });
    }
});
exports.getSensorLogs = getSensorLogs;
