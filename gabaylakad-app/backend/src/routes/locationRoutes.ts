import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import {
  getAllLocations,
  getLocationById,
  createLocation,
  updateLocation,
  deleteLocation,
  getLocationHistory,
  getLocationHistoryBySerial
} from '../controllers/locationController';

const router = Router();

// Device POST endpoint - allows both user and device tokens
router.post('/', authenticateToken, createLocation);

// User GET endpoints - requires user token
router.get('/', authenticateToken, getAllLocations);
router.get('/history/serial/:serial_number', authenticateToken, getLocationHistoryBySerial);
router.get('/:id', authenticateToken, getLocationById);
router.put('/:id', authenticateToken, updateLocation);
router.delete('/:id', authenticateToken, deleteLocation);
router.get('/history/:device_id', authenticateToken, getLocationHistory);

export default router;
