import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import { getSensorData } from '../controllers/sensorController';
import { createActivityLog } from '../controllers/activityController';

const router = Router();

router.get('/', authenticateToken, getSensorData);

// Create sensor log via activity endpoint (emits real-time event)
router.post('/', authenticateToken, createActivityLog);

export default router;