import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import {
  getWaterDetectorStatus,
  getWaterDetectorHistory,
  createWaterDetectionEvent,
  getWaterDetectorStats
} from '../controllers/waterController';

const router = Router();

/**
 * GET /api/water - Get latest water detector status
 * Requires authentication
 */
router.get('/', authenticateToken, getWaterDetectorStatus);

/**
 * GET /api/water/history - Get water detection history
 * Query params: startDate, endDate, limit
 * Requires authentication
 */
router.get('/history', authenticateToken, getWaterDetectorHistory);

/**
 * GET /api/water/stats - Get water detection statistics
 * Query params: days (default: 7)
 * Requires authentication
 */
router.get('/stats', authenticateToken, getWaterDetectorStats);

/**
 * POST /api/water - Create water detection event
 * Called by Arduino device when water is detected
 * Body: { device_id, detected, sensor_value?, sensitivity_level? }
 * No authentication required (device sends data)
 */
router.post('/', createWaterDetectionEvent);

export default router;
