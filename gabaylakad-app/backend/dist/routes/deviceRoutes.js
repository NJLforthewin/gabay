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
const express_1 = require("express");
const authMiddleware_1 = require("../middleware/authMiddleware");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const db_1 = require("../utils/db");
const deviceController_1 = require("../controllers/deviceController");
const router = (0, express_1.Router)();
// Device auto-authentication endpoint (no user auth needed)
router.post('/auth', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { device_id, serial_number } = req.body;
        console.log('[DEVICE-AUTH] Request received:', { device_id, serial_number });
        if (!device_id || !serial_number) {
            return res.status(400).json({
                error: 'Missing device_id or serial_number'
            });
        }
        // Verify device exists in database
        console.log('[DEVICE-AUTH] Querying database...');
        const result = yield (0, db_1.query)('SELECT * FROM device WHERE device_id = ? AND serial_number = ?', [device_id, serial_number]);
        console.log('[DEVICE-AUTH] Query result:', result);
        const rows = Array.isArray(result) ? result : result[0] || result.rows || [];
        console.log('[DEVICE-AUTH] Extracted rows:', rows);
        if (!rows || rows.length === 0) {
            return res.status(404).json({
                error: 'Device not found or invalid credentials'
            });
        }
        // Generate JWT token for device (24 hour validity)
        const token = jsonwebtoken_1.default.sign({
            deviceId: device_id,
            serial_number: serial_number,
            type: 'device'
        }, process.env.JWT_SECRET || 'your-secret-key', { expiresIn: '24h' });
        console.log(`[DEVICE-AUTH] ✓ Token generated for device ${device_id} (${serial_number})`);
        return res.status(200).json({
            accessToken: token,
            device_id,
            serial_number,
            expiresIn: 86400
        });
    }
    catch (error) {
        console.error('[DEVICE-AUTH] Error:', error);
        return res.status(500).json({
            error: 'Failed to authenticate device'
        });
    }
}));
router.get('/', authMiddleware_1.authenticateToken, deviceController_1.getAllDevices);
router.get('/serial/:serial_number', authMiddleware_1.authenticateToken, deviceController_1.getDeviceBySerial);
router.get('/:id', authMiddleware_1.authenticateToken, deviceController_1.getDeviceById);
router.post('/', authMiddleware_1.authenticateToken, deviceController_1.createDevice);
router.put('/:id', authMiddleware_1.authenticateToken, deviceController_1.updateDevice);
router.delete('/:id', authMiddleware_1.authenticateToken, deviceController_1.deleteDevice);
exports.default = router;
