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
exports.logBatteryStatus = exports.deleteBattery = exports.updateBattery = exports.createBattery = exports.getBatteryById = exports.getAllBatteries = void 0;
const db_1 = __importDefault(require("../../db/db"));
const smartFilters_1 = require("../utils/smartFilters");
const getAllBatteries = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        const userId = (_a = req.user) === null || _a === void 0 ? void 0 : _a.userId;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        }
        const [rows] = yield db_1.default.query('SELECT * FROM battery WHERE user_id = ?', [userId]);
        res.json(rows);
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error: error instanceof Error ? error.message : error });
    }
});
exports.getAllBatteries = getAllBatteries;
const getBatteryById = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _b;
    try {
        const userId = (_b = req.user) === null || _b === void 0 ? void 0 : _b.userId;
        if (!userId)
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const [rows] = yield db_1.default.query('SELECT * FROM battery WHERE battery_id = ? AND user_id = ?', [id, userId]);
        const batteries = rows;
        if (batteries.length === 0)
            return res.status(404).json({ message: 'Battery not found' });
        res.json(batteries[0]);
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.getBatteryById = getBatteryById;
const createBattery = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _c;
    try {
        const userId = (_c = req.user) === null || _c === void 0 ? void 0 : _c.userId;
        if (!userId)
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const battery = Object.assign(Object.assign({}, req.body), { user_id: userId });
        const [result] = yield db_1.default.query('INSERT INTO battery SET ?', [battery]);
        const insertResult = result;
        res.status(201).json(Object.assign({ battery_id: insertResult.insertId }, battery));
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.createBattery = createBattery;
const updateBattery = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _d;
    try {
        const userId = (_d = req.user) === null || _d === void 0 ? void 0 : _d.userId;
        if (!userId)
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const battery = req.body;
        const [result] = yield db_1.default.query('UPDATE battery SET ? WHERE battery_id = ? AND user_id = ?', [battery, id, userId]);
        const updateResult = result;
        if (updateResult.affectedRows === 0)
            return res.status(404).json({ message: 'Battery not found' });
        res.json(Object.assign({ battery_id: id }, battery));
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.updateBattery = updateBattery;
const deleteBattery = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _e;
    try {
        const userId = (_e = req.user) === null || _e === void 0 ? void 0 : _e.userId;
        if (!userId)
            return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const [result] = yield db_1.default.query('DELETE FROM battery WHERE battery_id = ? AND user_id = ?', [id, userId]);
        const deleteResult = result;
        if (deleteResult.affectedRows === 0)
            return res.status(404).json({ message: 'Battery not found' });
        res.json({ message: 'Battery deleted' });
    }
    catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
});
exports.deleteBattery = deleteBattery;
/**
 * Log device battery status (called by Arduino/ESP32 device)
 * Called when device reports battery level
 * Option A: New dedicated endpoint for device data (no auth required)
 *
 * Expected payload:
 * {
 *   "device_id": 63,
 *   "battery_level": 85
 * }
 */
const logBatteryStatus = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { device_id, battery_level } = req.body;
        if (!device_id || battery_level === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: device_id, battery_level'
            });
        }
        const numLevel = parseFloat(String(battery_level));
        // Verify device exists
        const [deviceRows] = yield db_1.default.query('SELECT serial_number FROM device WHERE device_id = ?', [device_id]);
        if (deviceRows.length === 0) {
            return res.status(404).json({ success: false, message: 'Device not found' });
        }
        const serial_number = deviceRows[0].serial_number;
        // ✅ SMART FILTER: Check if we should save
        const { shouldSave, reason, lastLevel } = yield (0, smartFilters_1.shouldSaveBattery)(device_id, numLevel, db_1.default);
        console.log('[Battery Smart Filter]', {
            device_id,
            currentLevel: battery_level,
            lastLevel,
            shouldSave,
            reason
        });
        // ✅ ALWAYS emit socket event (real-time dashboard needs current %)
        const io = req.app.get('io');
        if (io) {
            io.emit('battery_update', {
                device_id,
                serial_number,
                battery_level: numLevel,
                timestamp: new Date().toISOString()
            });
            console.log(`🔋 Battery update emitted for device ${device_id}: ${numLevel}%`);
        }
        // ✅ CONDITIONALLY save to database
        let battery_id = null;
        if (shouldSave) {
            const [result] = yield db_1.default.query(`INSERT INTO battery_status (device_id, battery_level, timestamp) 
                 VALUES (?, ?, NOW())`, [device_id, battery_level]);
            battery_id = result.insertId;
            console.log(`✅ Battery saved: device ${device_id} = ${battery_level}%`);
            // Update device_status for dashboard
            yield db_1.default.query(`UPDATE device_status 
                 SET battery_level_last = ?, updated_at = NOW()
                 WHERE device_id = ?`, [battery_level, device_id]).catch(() => {
                // Silent fail for device_status update
            });
            // If battery is low, create alert
            if (numLevel < 20) {
                try {
                    const [userRows] = yield db_1.default.query('SELECT user_id FROM user WHERE device_id = ?', [device_id]);
                    if (userRows.length > 0) {
                        const user_id = userRows[0].user_id;
                        yield db_1.default.query(`INSERT INTO alert (device_id, user_id, serial_number, alert_type, alert_description, trigger_type, timestamp)
                             VALUES (?, ?, ?, ?, ?, ?, NOW())`, [device_id, user_id, serial_number, 'Low Battery', `Battery level at ${battery_level}%`, 'battery_low']);
                        console.log(`⚠️ Low battery alert created for device ${device_id}`);
                    }
                }
                catch (alertError) {
                    console.error('[Battery Alert Error]', alertError);
                }
            }
        }
        else {
            console.log(`⏩ Battery skipped: ${reason}`);
        }
        res.status(201).json({
            success: true,
            message: shouldSave ? 'Battery logged' : 'Battery received (not logged)',
            device_id,
            serial_number,
            battery_level: numLevel,
            battery_id,
            timestamp: new Date().toISOString()
        });
    }
    catch (error) {
        console.error('[logBatteryStatus ERROR]', error);
        res.status(500).json({
            success: false,
            message: 'Failed to log battery status',
            error: error instanceof Error ? error.message : String(error)
        });
    }
});
exports.logBatteryStatus = logBatteryStatus;
