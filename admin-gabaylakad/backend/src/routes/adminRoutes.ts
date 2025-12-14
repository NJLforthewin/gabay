import { Router } from 'express';
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware';
import * as authController from '../controllers/adminAuthController';
import * as deviceController from '../controllers/adminDeviceController';
import * as userController from '../controllers/adminUserController';
import * as systemController from '../controllers/adminSystemController';

const router = Router();

// ========== AUTH ENDPOINT (NO AUTH REQUIRED) ==========
router.post('/login', authController.adminLogin);

// Middleware: Require authentication + admin role for all routes below
router.use(authenticateToken);
router.use(requireAdmin);

// ========== DEVICE ENDPOINTS ==========
router.get('/devices', deviceController.listDevices);
router.get('/devices/stats/count', deviceController.getDeviceStats);
router.get('/devices/:deviceId', deviceController.getDeviceStatus);
router.post('/devices/:deviceId/activate', deviceController.activateDevice);
router.post('/devices/:deviceId/deactivate', deviceController.deactivateDevice);

// ===== NEW: DEVICE HEALTH & MONITORING ENDPOINTS =====
router.get('/devices/:deviceId/health', deviceController.getDeviceHealth);
router.get('/devices/:deviceId/health-history', deviceController.getDeviceHealthHistory);
router.get('/devices/:deviceId/alerts', deviceController.getDeviceAlerts);
router.get('/devices/:deviceId/sensor-status', deviceController.getDeviceSensorStatus);
router.get('/devices/:deviceId/night-reflector-status', deviceController.getDeviceNightReflectorStatus);
router.get('/devices/:deviceId/gsm-status', deviceController.getDeviceGsmStatus);
router.get('/devices/:deviceId/location', deviceController.getDeviceLocation);
router.post('/alerts/:alertId/acknowledge', deviceController.acknowledgeAlert);
router.get('/dashboard/device-stats', deviceController.getDashboardDeviceStats);

// ========== USER ENDPOINTS ==========
router.get('/users', userController.listUsers);
router.get('/users/stats/summary', userController.getUserStats);
router.get('/users/:userId', userController.getUserDetails);
router.post('/users/:userId/verify', userController.verifyUser);
router.post('/users/:userId/deactivate', userController.deactivateUser);
router.post('/users/:userId/activate', userController.activateUser);
router.post('/users/:userId/delete', userController.deleteUser);
router.post('/users/:userId/restore', userController.restoreUser);
router.delete('/users/:userId/permanent', userController.permanentlyDeleteUser);
router.post('/users/:userId/promote-admin', userController.promoteToAdmin);
router.post('/users/:userId/demote-admin', userController.demoteFromAdmin);

// ========== SYSTEM ENDPOINTS ==========
router.get('/system/overview', systemController.getSystemOverview);
router.get('/system/audit-log', systemController.getAuditLog);
router.get('/system/device-diagnostics', systemController.getDeviceDiagnostics);
router.get('/system/health', systemController.getSystemHealth);

export default router;
