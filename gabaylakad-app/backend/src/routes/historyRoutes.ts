import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { getHistoryStats } from '../controllers/historyController';

const router = Router();

/**
 * POST /api/history/stats
 * Calculate comprehensive statistics for device history within date range
 * Body: { startDate, endDate, deviceId?, serialNumber? }
 * Returns: Peak activity time, avg daily distance, most frequent location, device uptime
 */
router.post('/stats', authenticateToken, getHistoryStats);

export default router;
