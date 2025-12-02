import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import {
  getAllBatteries,
  getBatteryById,
  createBattery,
  updateBattery,
  deleteBattery,
  logBatteryStatus
} from '../controllers/batteryController';

const router = Router();

router.get('/', authenticateToken, getAllBatteries);
router.get('/:id', authenticateToken, getBatteryById);
router.post('/', authenticateToken, createBattery);
router.put('/:id', authenticateToken, updateBattery);
router.delete('/:id', authenticateToken, deleteBattery);

// ✅ OPTION A: New dedicated endpoint for Arduino/ESP32 device battery logging (no auth)
router.post('/status/log', logBatteryStatus);

export default router;
