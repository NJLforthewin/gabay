import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import jwt from 'jsonwebtoken';
import { query as dbQuery } from '../utils/db';
import { createLocation } from '../controllers/locationController';
import {
  getAllDevices,
  getDeviceById,
  createDevice,
  updateDevice,
  deleteDevice,
  getDeviceBySerial,
  receiveBatteryStatus,
  receiveDeviceHealth,
  getDeviceHealthHistory
} from '../controllers/deviceController';
import {
  getPowerStatus,
  togglePowerStatus,
  getOnlineStatus,
  initializePowerControl
} from '../controllers/powerController';

const router = Router();

// Device auto-authentication endpoint (no user auth needed)
router.post('/auth', async (req: Request, res: Response) => {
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
        const [deviceRows] = await dbQuery(
            'SELECT d.*, u.user_id FROM device d LEFT JOIN "user" u ON d.device_id = u.device_id WHERE d.device_id = $1 AND d.serial_number = $2',
            [device_id, serial_number]
        );
        console.log('[DEVICE-AUTH] Query result:', deviceRows);

        if (!deviceRows || (deviceRows as any[]).length === 0) {
            return res.status(404).json({ 
                error: 'Device not found or invalid credentials' 
            });
        }

        const device = (deviceRows as any[])[0];
        const userId = device.user_id || device_id; // Use user_id if available, otherwise use device_id as fallback

        // Get JWT secret from environment
        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            console.error('[DEVICE-AUTH] ❌ JWT_SECRET not configured');
            return res.status(500).json({ error: 'Server configuration error' });
        }

        // Generate JWT token for device (24 hour validity)
        const token = jwt.sign(
            { 
                userId: userId,
                deviceId: device_id, 
                serial_number: serial_number,
                type: 'device'
            },
            jwtSecret,
            { expiresIn: '24h' }
        );

        console.log(`[DEVICE-AUTH] ✓ Token generated for device ${device_id} (${serial_number})`);

        return res.status(200).json({ 
            accessToken: token,
            device_id,
            serial_number,
            expiresIn: 86400
        });

    } catch (error) {
        console.error('[DEVICE-AUTH] Error:', error);
        return res.status(500).json({ 
            error: 'Failed to authenticate device' 
        });
    }
});

// Device location endpoint - allows devices to report their location
// Accepts either device token (from /auth) or basic device_id + serial_number
router.post('/location/report', async (req: Request, res: Response) => {
    try {
        const { device_id, serial_number, latitude, longitude, altitude, speed, heading, accuracy, signal_strength, timestamp } = req.body;
        
        // Validate required fields
        if (!device_id || !serial_number || latitude === undefined || longitude === undefined) {
            return res.status(400).json({ 
                error: 'Missing required fields: device_id, serial_number, latitude, longitude' 
            });
        }

        // Verify device exists and credentials match
        const deviceResult = await dbQuery(
            'SELECT * FROM device WHERE device_id = $1 AND serial_number = $2',
            [device_id, serial_number]
        );
        
        const rows = Array.isArray(deviceResult) ? deviceResult[0] : (deviceResult as any).rows || [];
        if (!rows || (rows as any[]).length === 0) {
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
            user: { userId: null },  // Device doesn't have a user ID
            app: req.app
        } as any;

        // Use createLocation controller to handle the location save
        createLocation(mockAuthReq, res);

    } catch (error) {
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
});

router.get('/', authenticateToken, getAllDevices);
router.get('/serial/:serial_number', authenticateToken, getDeviceBySerial);
router.get('/:id', authenticateToken, getDeviceById);
router.post('/', authenticateToken, createDevice);
router.put('/:id', authenticateToken, updateDevice);
router.delete('/:id', authenticateToken, deleteDevice);

// ===== DEVICE HEALTH & BATTERY ENDPOINTS =====

// POST /api/devices/battery-status - Arduino sends battery data (NO AUTH)
router.post('/battery-status', receiveBatteryStatus);

// POST /api/devices/health - Arduino sends health/heartbeat data (NO AUTH)
router.post('/health', receiveDeviceHealth);

// GET /api/devices/:deviceId/health-history - Admin dashboard retrieves health trends (AUTH)
router.get('/:deviceId/health-history', authenticateToken, getDeviceHealthHistory);

// Power Control Routes
router.get('/power/status/:deviceId', authenticateToken, getPowerStatus);
router.post('/power/toggle/:deviceId', authenticateToken, togglePowerStatus);
router.get('/power/online/:deviceId', authenticateToken, getOnlineStatus);
router.post('/power/init/:deviceId', authenticateToken, initializePowerControl);

export default router;
