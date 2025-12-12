import { getAllDevices } from '../controllers/dashboardController';

import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware';
import {
  getDashboardData,
  getDeviceStatus,
  getBatteryLevels,
  getRecentAlerts,
  getReflectorStatus,
  getActivitySummary,
  getWaterDetectorStatus,
  getUserActivitySummary,
  getUserActivityLog
} from '../controllers/dashboardController';

const router = Router();

router.get('/device', authenticateToken, getAllDevices);
router.get('/', authenticateToken, getDashboardData);
router.get('/devices/:id/status', authenticateToken, getDeviceStatus);
router.get('/battery', authenticateToken, getBatteryLevels);
router.get('/alerts', authenticateToken, getRecentAlerts);
router.get('/reflectors', authenticateToken, getReflectorStatus);
router.get('/activity', authenticateToken, getActivitySummary);
router.get('/water', authenticateToken, getWaterDetectorStatus);

import {
  getEmergencyStatus,
  getNightReflectorStatus,
  getActivityLog,
  getLocationData,
  getSensorLog,
  getObstacleStatus,
  getDeviceConnectivity
} from '../controllers/dashboardController';

router.get('/emergency', authenticateToken, getEmergencyStatus);
router.get('/nightreflector', authenticateToken, getNightReflectorStatus);
router.get('/activitylog', authenticateToken, getActivityLog);
router.get('/location', authenticateToken, getLocationData);
router.get('/obstacle', authenticateToken, getObstacleStatus);

// New: Sensor log endpoint for dashboard
router.get('/sensor', authenticateToken, getSensorLog);

// New: User activity endpoints for Recent Activity card
router.get('/user-activity-summary', authenticateToken, getUserActivitySummary);
router.get('/user-activity', authenticateToken, getUserActivityLog);

// New: Device connectivity status endpoint
router.get('/device-connectivity', authenticateToken, getDeviceConnectivity);


import { getDeviceInfo, getDeviceInfoById } from '../controllers/locationController';
import { getDashboardDeviceBySerial } from '../controllers/dashboardController';
// New: Allow fetching device info for any deviceId (admin/flexible)
router.get('/device/:deviceId', authenticateToken, getDeviceInfoById);
router.get('/device/serial/:serial_number', authenticateToken, getDashboardDeviceBySerial);

export default router;
