"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authMiddleware_1 = require("../middleware/authMiddleware");
const authController = __importStar(require("../controllers/adminAuthController"));
const deviceController = __importStar(require("../controllers/adminDeviceController"));
const userController = __importStar(require("../controllers/adminUserController"));
const systemController = __importStar(require("../controllers/adminSystemController"));
const router = (0, express_1.Router)();
// ========== AUTH ENDPOINT (NO AUTH REQUIRED) ==========
router.post('/login', authController.adminLogin);
// Middleware: Require authentication + admin role for all routes below
router.use(authMiddleware_1.authenticateToken);
router.use(authMiddleware_1.requireAdmin);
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
exports.default = router;
