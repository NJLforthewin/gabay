import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import jwt from 'jsonwebtoken';
import { query as dbQuery } from '../utils/db';
import {
  getAllDevices,
  getDeviceById,
  createDevice,
  updateDevice,
  deleteDevice,
  getDeviceBySerial
} from '../controllers/deviceController';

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
        const result = await dbQuery(
            'SELECT * FROM device WHERE device_id = ? AND serial_number = ?',
            [device_id, serial_number]
        );
        console.log('[DEVICE-AUTH] Query result:', result);
        
        const rows = Array.isArray(result) ? result : (result as any)[0] || result.rows || [];
        console.log('[DEVICE-AUTH] Extracted rows:', rows);

        if (!rows || (rows as any[]).length === 0) {
            return res.status(404).json({ 
                error: 'Device not found or invalid credentials' 
            });
        }

        // Generate JWT token for device (24 hour validity)
        const token = jwt.sign(
            { 
                deviceId: device_id, 
                serial_number: serial_number,
                type: 'device'
            },
            process.env.JWT_SECRET || 'your-secret-key',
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

router.get('/', authenticateToken, getAllDevices);
router.get('/serial/:serial_number', authenticateToken, getDeviceBySerial);
router.get('/:id', authenticateToken, getDeviceById);
router.post('/', authenticateToken, createDevice);
router.put('/:id', authenticateToken, updateDevice);
router.delete('/:id', authenticateToken, deleteDevice);

export default router;
