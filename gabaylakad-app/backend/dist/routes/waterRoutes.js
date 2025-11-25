"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authMiddleware_1 = require("../middleware/authMiddleware");
const waterController_1 = require("../controllers/waterController");
const router = (0, express_1.Router)();
/**
 * GET /api/water - Get latest water detector status
 * Requires authentication
 */
router.get('/', authMiddleware_1.authenticateToken, waterController_1.getWaterDetectorStatus);
/**
 * GET /api/water/history - Get water detection history
 * Query params: startDate, endDate, limit
 * Requires authentication
 */
router.get('/history', authMiddleware_1.authenticateToken, waterController_1.getWaterDetectorHistory);
/**
 * GET /api/water/stats - Get water detection statistics
 * Query params: days (default: 7)
 * Requires authentication
 */
router.get('/stats', authMiddleware_1.authenticateToken, waterController_1.getWaterDetectorStats);
/**
 * POST /api/water - Create water detection event
 * Called by Arduino device when water is detected
 * Body: { device_id, detected, sensor_value?, sensitivity_level? }
 * No authentication required (device sends data)
 */
router.post('/', waterController_1.createWaterDetectionEvent);
exports.default = router;
