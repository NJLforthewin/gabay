import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { getActivityLogs } from '../controllers/activityController';

const router = Router();

// Activity log filtering endpoint
router.get('/', authenticateToken, getActivityLogs);

export default router;
