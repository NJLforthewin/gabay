import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { getActivityLogs, createActivityLog } from '../controllers/activityController';

const router = Router();

// Activity log filtering endpoint
router.get('/', authenticateToken, getActivityLogs);

// Create activity log endpoint (emits real-time event)
router.post('/', authenticateToken, createActivityLog);

export default router;
