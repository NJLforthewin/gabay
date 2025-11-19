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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getActivityLogs = void 0;
const db_1 = __importDefault(require("../../db/db"));
// Activity log filtering endpoint
const getActivityLogs = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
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
    const params = [];
    if (serial_number) {
        queryStr += ' JOIN device d ON al.device_id = d.device_id WHERE d.serial_number = ?';
        params.push(serial_number);
    }
    else {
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
        const [rows] = yield db_1.default.query(queryStr, params);
        console.log('[ACTIVITY RESULT]', { rowCount: rows.length });
        res.json({ success: true, data: rows });
    }
    catch (error) {
        console.error('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!');
        console.error('[getActivityLogs ERROR]', {
            error,
            queryStr,
            params,
            queryParams: req.query,
            time: new Date().toISOString()
        });
        console.error('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!');
        res.status(500).json({ success: false, message: 'Failed to fetch activity logs', error: (error && typeof error === 'object' && 'message' in error) ? error.message : String(error) });
    }
    console.log('==============================');
});
exports.getActivityLogs = getActivityLogs;
