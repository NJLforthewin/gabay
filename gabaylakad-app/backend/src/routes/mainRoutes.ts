import { Router } from 'express';
import { dashboard, getUserProfile, updateProfile, history, exportHistory } from '../controllers/mainController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();

router.get('/dashboard', authenticateToken, dashboard);
router.get('/profile', authenticateToken, getUserProfile);
router.put('/profile', authenticateToken, updateProfile);
router.get('/history', authenticateToken, history);
router.get('/history/export', authenticateToken, exportHistory);

export default router;
