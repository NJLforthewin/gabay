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
const locationController_1 = require("../controllers/locationController");
const deviceController_1 = require("../controllers/deviceController");
const powerController_1 = require("../controllers/powerController");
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
        const [deviceRows] = yield (0, db_1.query)('SELECT d.*, u.user_id FROM device d LEFT JOIN "user" u ON d.device_id = u.device_id WHERE d.device_id = $1 AND d.serial_number = $2', [device_id, serial_number]);
        console.log('[DEVICE-AUTH] Query result:', deviceRows);
        if (!deviceRows || deviceRows.length === 0) {
            return res.status(404).json({
                error: 'Device not found or invalid credentials'
            });
        }
        const device = deviceRows[0];
        const userId = device.user_id || device_id; // Use user_id if available, otherwise use device_id as fallback
        // Get JWT secret from environment
        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            console.error('[DEVICE-AUTH] ❌ JWT_SECRET not configured');
            return res.status(500).json({ error: 'Server configuration error' });
        }
        // Generate JWT token for device (24 hour validity)
        const token = jsonwebtoken_1.default.sign({
            userId: userId,
            deviceId: device_id,
            serial_number: serial_number,
            type: 'device'
        }, jwtSecret, { expiresIn: '24h' });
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
// Device location endpoint - allows devices to report their location
// Accepts either device token (from /auth) or basic device_id + serial_number
router.post('/location/report', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { device_id, serial_number, latitude, longitude, altitude, speed, heading, accuracy, signal_strength, timestamp } = req.body;
        // Validate required fields
        if (!device_id || !serial_number || latitude === undefined || longitude === undefined) {
            return res.status(400).json({
                error: 'Missing required fields: device_id, serial_number, latitude, longitude'
            });
        }
        // Verify device exists and credentials match
        const deviceResult = yield (0, db_1.query)('SELECT * FROM device WHERE device_id = $1 AND serial_number = $2', [device_id, serial_number]);
        const rows = Array.isArray(deviceResult) ? deviceResult[0] : deviceResult.rows || [];
        if (!rows || rows.length === 0) {
            return res.status(401).json({
                error: 'Device authentication failed'
            });
        }
        const now = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.log(`${now} [INFO]: 📍 [server]: Device location received from ${serial_number}`);
        // Create a mock AuthRequest to pass to createLocation
        const mockAuthReq = {
            body: {
                device_id,
                latitude,
                longitude,
                altitude: altitude || null,
                speed: speed || null,
                heading: heading || null,
                accuracy: accuracy || null,
                signal_strength: signal_strength || null,
                timestamp: timestamp || new Date().toISOString()
            },
            user: { userId: null },
            app: req.app
        };
        // Use createLocation controller to handle the location save
        (0, locationController_1.createLocation)(mockAuthReq, res);
    }
    catch (error) {
        const errorTime = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.error(`${errorTime} [ERROR]: ❌ [server]: Device location report failed`);
        console.error('Error details:', error instanceof Error ? error.message : error);
        return res.status(500).json({
            error: 'Failed to process location data'
        });
    }
}));
router.get('/', authMiddleware_1.authenticateToken, deviceController_1.getAllDevices);
router.get('/serial/:serial_number', authMiddleware_1.authenticateToken, deviceController_1.getDeviceBySerial);
router.get('/:id', authMiddleware_1.authenticateToken, deviceController_1.getDeviceById);
router.post('/', authMiddleware_1.authenticateToken, deviceController_1.createDevice);
router.put('/:id', authMiddleware_1.authenticateToken, deviceController_1.updateDevice);
router.delete('/:id', authMiddleware_1.authenticateToken, deviceController_1.deleteDevice);
// ===== DEVICE HEALTH & BATTERY ENDPOINTS =====
// POST /api/devices/battery-status - Arduino sends battery data (NO AUTH)
router.post('/battery-status', deviceController_1.receiveBatteryStatus);
// POST /api/devices/health - Arduino sends health/heartbeat data (NO AUTH)
router.post('/health', deviceController_1.receiveDeviceHealth);
// GET /api/devices/:deviceId/health-history - Admin dashboard retrieves health trends (AUTH)
router.get('/:deviceId/health-history', authMiddleware_1.authenticateToken, deviceController_1.getDeviceHealthHistory);
// Power Control Routes
router.get('/power/status/:deviceId', authMiddleware_1.authenticateToken, powerController_1.getPowerStatus);
router.post('/power/toggle/:deviceId', authMiddleware_1.authenticateToken, powerController_1.togglePowerStatus);
router.get('/power/online/:deviceId', authMiddleware_1.authenticateToken, powerController_1.getOnlineStatus);
router.post('/power/init/:deviceId', authMiddleware_1.authenticateToken, powerController_1.initializePowerControl);
exports.default = router;
