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
exports.deleteAlert = exports.updateAlert = exports.createAlert = exports.getAlertById = exports.getAllAlerts = void 0;
const db_1 = __importDefault(require("../../db/db"));
const userActivityLogger_1 = require("../utils/userActivityLogger");
const getAllAlerts = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        }
        const [rows] = yield db_1.default.query('SELECT * FROM alert WHERE user_id = ?', [userId]);
        res.json(rows);
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error: error instanceof Error ? error.message : error });
    }
});
exports.getAllAlerts = getAllAlerts;
const getAlertById = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _b;
    try {
        const userId = (_b = req.user) === null || _b === void 0 ? void 0 : _b.userId;
        if (!userId)
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const [rows] = yield db_1.default.query('SELECT * FROM alert WHERE alert_id = ? AND user_id = ?', [id, userId]);
        const alerts = rows;
        if (alerts.length === 0)
            return res.status(404).json({ message: 'Alert not found' });
        res.json(alerts[0]);
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.getAlertById = getAlertById;
const createAlert = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _c;
    try {
        const userId = (_c = req.user) === null || _c === void 0 ? void 0 : _c.userId;
        if (!userId)
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const alert = Object.assign(Object.assign({}, req.body), { user_id: userId });
        const [result] = yield db_1.default.query('INSERT INTO alert SET ?', [alert]);
        const insertResult = result;
        // Also insert into emergency_log if alert_type is Emergency
        if (alert.alert_type && alert.alert_type.toLowerCase() === 'emergency') {
            try {
                const [emergencyResult] = yield db_1.default.query('INSERT INTO emergency_log (device_id, event_type, status, triggered_by, timestamp) VALUES (?, ?, ?, ?, NOW())', [
                    alert.device_id,
                    alert.alert_type,
                    alert.status || null,
                    alert.trigger_type || null
                ]);
                // Log user activity for emergency alert
                yield (0, userActivityLogger_1.logUserActivity)(userId, 'emergency_alert_triggered', {
                    device_id: alert.device_id,
                    alert_type: alert.alert_type,
                    status: alert.status || null,
                    trigger_type: alert.trigger_type || null,
                    timestamp: new Date().toISOString()
                }, req.app);
                // Emit real-time emergency alert via socket
                const io = req.app.get('io');
                if (io) {
                    io.emit('emergency_alert', {
                        id: emergencyResult.insertId,
                        device_id: alert.device_id,
                        type: alert.alert_type,
                        triggered_by: alert.trigger_type || null,
                        status: alert.status || null,
                        timestamp: new Date().toISOString()
                    });
                }
            }
            catch (elogErr) {
                // Failed to write to emergency_log
            }
        }
        res.status(201).json(Object.assign({ alert_id: insertResult.insertId }, alert));
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.createAlert = createAlert;
const updateAlert = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _d;
    try {
        const userId = (_d = req.user) === null || _d === void 0 ? void 0 : _d.userId;
        if (!userId)
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const alert = req.body;
        const [result] = yield db_1.default.query('UPDATE alert SET ? WHERE alert_id = ? AND user_id = ?', [alert, id, userId]);
        const updateResult = result;
        if (updateResult.affectedRows === 0)
            return res.status(404).json({ message: 'Alert not found' });
        res.json(Object.assign({ alert_id: id }, alert));
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.updateAlert = updateAlert;
const deleteAlert = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _e;
    try {
        const userId = (_e = req.user) === null || _e === void 0 ? void 0 : _e.userId;
        if (!userId)
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const [result] = yield db_1.default.query('DELETE FROM alert WHERE alert_id = ? AND user_id = ?', [id, userId]);
        const deleteResult = result;
        if (deleteResult.affectedRows === 0)
            return res.status(404).json({ message: 'Alert not found' });
        res.json({ message: 'Alert deleted' });
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.deleteAlert = deleteAlert;
