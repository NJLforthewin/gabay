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
exports.saveNightReflectorEvent = exports.deleteReflector = exports.updateReflector = exports.createReflector = exports.getReflectorById = exports.getAllReflectors = void 0;
const db_1 = __importDefault(require("../../db/db"));
const db_2 = require("../utils/db");
/**
 * Helper: Format logs with timestamp
 */
const formatLog = (emoji, message) => {
    const now = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    return `${now} [INFO]: ${emoji} [server]: ${message}`;
};
// TODO: integrate with IoT device data stream
const getAllReflectors = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        }
        const [rows] = yield db_1.default.query('SELECT * FROM reflector WHERE user_id = ?', [userId]);
        res.json(rows);
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error: error instanceof Error ? error.message : error });
    }
});
exports.getAllReflectors = getAllReflectors;
const getReflectorById = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _b;
    try {
        const userId = (_b = req.user) === null || _b === void 0 ? void 0 : _b.userId;
        if (!userId)
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const [rows] = yield db_1.default.query('SELECT * FROM reflector WHERE reflector_id = ? AND user_id = ?', [id, userId]);
        const reflectors = rows;
        if (reflectors.length === 0)
            return res.status(404).json({ message: 'Reflector not found' });
        res.json(reflectors[0]);
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.getReflectorById = getReflectorById;
const createReflector = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _c;
    try {
        const userId = (_c = req.user) === null || _c === void 0 ? void 0 : _c.userId;
        if (!userId)
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const reflector = Object.assign(Object.assign({}, req.body), { user_id: userId });
        const [result] = yield db_1.default.query('INSERT INTO reflector SET ?', [reflector]);
        const insertResult = result;
        res.status(201).json(Object.assign({ reflector_id: insertResult.insertId }, reflector));
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.createReflector = createReflector;
const updateReflector = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _d;
    try {
        const userId = (_d = req.user) === null || _d === void 0 ? void 0 : _d.userId;
        if (!userId)
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const reflector = req.body;
        const [result] = yield db_1.default.query('UPDATE reflector SET ? WHERE reflector_id = ? AND user_id = ?', [reflector, id, userId]);
        const updateResult = result;
        if (updateResult.affectedRows === 0)
            return res.status(404).json({ message: 'Reflector not found' });
        res.json(Object.assign({ reflector_id: id }, reflector));
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.updateReflector = updateReflector;
const deleteReflector = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _e;
    try {
        const userId = (_e = req.user) === null || _e === void 0 ? void 0 : _e.userId;
        if (!userId)
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const [result] = yield db_1.default.query('DELETE FROM reflector WHERE reflector_id = ? AND user_id = ?', [id, userId]);
        const deleteResult = result;
        if (deleteResult.affectedRows === 0)
            return res.status(404).json({ message: 'Reflector not found' });
        res.json({ message: 'Reflector deleted' });
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.deleteReflector = deleteReflector;
// ==================== NIGHT REFLECTOR EVENT HANDLING ====================
/**
 * Save night reflector event (dark_detected or light_detected)
 * Called from /api/activity endpoint when Arduino sends night reflector events
 *
 * Logic:
 * - dark_detected: Saved to night_reflector_status table (LED ON)
 * - light_detected: Saved to night_reflector_status table + logged to activity_log (LED OFF - state change)
 */
const saveNightReflectorEvent = (device_id, event_type, payload) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        // Use lowercase 'on'/'off' to match the database enum
        const status = event_type === 'dark_detected' ? 'on' : 'off';
        // 1. Save to night_reflector_status table WITH payload
        yield (0, db_2.query)(`INSERT INTO night_reflector_status (device_id, status, payload, timestamp) VALUES (?, ?, ?, ?)`, [device_id, status, JSON.stringify(payload || {}), new Date()]);
        console.log(formatLog('🌙', 'Night reflector event saved'));
        // 2. Log BOTH dark_detected and light_detected to sensor_log (NOT activity_log)
        // Use the actual payload from Arduino instead of hardcoding it
        const payloadToLog = payload || {
            led_status: event_type === 'dark_detected' ? 'ON' : 'OFF',
            brightness_level: event_type === 'dark_detected' ? 'low' : 'high'
        };
        yield (0, db_2.query)(`INSERT INTO sensor_log (device_id, sensor_type, sensor_value, timestamp) VALUES (?, ?, ?, ?)`, [device_id, event_type, JSON.stringify(payloadToLog), new Date()]);
        console.log(formatLog('📡', 'Night reflector event logged to sensor_log'));
        return true;
    }
    catch (error) {
        console.error(formatLog('⚠️', 'Night reflector save failed'));
        return false;
    }
});
exports.saveNightReflectorEvent = saveNightReflectorEvent;
