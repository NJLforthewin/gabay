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
exports.deleteAlert = exports.updateAlert = exports.createAlert = exports.getAlertById = exports.getAllAlerts = void 0;
const db_1 = require("../utils/db");
const userActivityLogger_1 = require("../utils/userActivityLogger");
const getAllAlerts = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        }
        const result = yield (0, db_1.query)('SELECT * FROM alert WHERE user_id = $1', [userId]);
        const rows = result[0];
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
        const result = yield (0, db_1.query)('SELECT * FROM alert WHERE alert_id = $1 AND user_id = $2', [id, userId]);
        const rows = result[0];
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
    var _c, _d, _e;
    try {
        const userId = (_c = req.user) === null || _c === void 0 ? void 0 : _c.userId;
        if (!userId)
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { device_id, alert_type, alert_description, trigger_type } = req.body;
        const result = yield (0, db_1.query)('INSERT INTO alert (device_id, user_id, alert_type, alert_description, trigger_type, timestamp) VALUES ($1, $2, $3, $4, $5, NOW()) RETURNING alert_id', [device_id, userId, alert_type, alert_description, trigger_type]);
        const rows = result[0];
        const alert_id = (_d = rows[0]) === null || _d === void 0 ? void 0 : _d.alert_id;
        // Also insert into emergency_log if alert_type is Emergency
        if (alert_type && alert_type.toLowerCase() === 'emergency') {
            try {
                const emergencyResult = yield (0, db_1.query)('INSERT INTO emergency_log (device_id, event_type, status, triggered_by, timestamp) VALUES ($1, $2, $3, $4, NOW()) RETURNING id', [device_id, alert_type, null, trigger_type]);
                const emergencyRows = emergencyResult[0];
                // Log user activity for emergency alert
                yield (0, userActivityLogger_1.logUserActivity)(userId, 'emergency_alert_triggered', {
                    device_id,
                    alert_type,
                    status: null,
                    trigger_type,
                    timestamp: new Date().toISOString()
                }, req.app);
                // Emit real-time emergency alert via socket
                const io = req.app.get('io');
                if (io) {
                    io.emit('emergency_alert', {
                        id: (_e = emergencyRows[0]) === null || _e === void 0 ? void 0 : _e.id,
                        device_id,
                        type: alert_type,
                        triggered_by: trigger_type || null,
                        status: null,
                        timestamp: new Date().toISOString()
                    });
                }
            }
            catch (elogErr) {
                // Failed to write to emergency_log
            }
        }
        res.status(201).json({ alert_id, device_id, alert_type, alert_description, trigger_type });
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.createAlert = createAlert;
const updateAlert = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _f;
    try {
        const userId = (_f = req.user) === null || _f === void 0 ? void 0 : _f.userId;
        if (!userId)
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const { is_resolved, resolved_at } = req.body;
        const result = yield (0, db_1.query)('UPDATE alert SET is_resolved = $1, resolved_at = $2 WHERE alert_id = $3 AND user_id = $4 RETURNING alert_id', [is_resolved, resolved_at, id, userId]);
        const rows = result[0];
        if (rows.length === 0)
            return res.status(404).json({ message: 'Alert not found' });
        res.json({ alert_id: id, is_resolved, resolved_at });
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.updateAlert = updateAlert;
const deleteAlert = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _g;
    try {
        const userId = (_g = req.user) === null || _g === void 0 ? void 0 : _g.userId;
        if (!userId)
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const [result] = yield (0, db_1.query)('DELETE FROM alert WHERE alert_id = $1 AND user_id = $2 RETURNING alert_id', [id, userId]);
        if (!result || result.length === 0)
            return res.status(404).json({ message: 'Alert not found' });
        res.json({ message: 'Alert deleted' });
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.deleteAlert = deleteAlert;
