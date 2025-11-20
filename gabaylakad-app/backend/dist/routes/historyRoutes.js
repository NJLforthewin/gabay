"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authMiddleware_1 = require("../middleware/authMiddleware");
const historyController_1 = require("../controllers/historyController");
const router = (0, express_1.Router)();
/**
 * POST /api/history/stats
 * Calculate comprehensive statistics for device history within date range
 * Body: { startDate, endDate, deviceId?, serialNumber? }
 * Returns: Peak activity time, avg daily distance, most frequent location, device uptime
 */
router.post('/stats', authMiddleware_1.authenticateToken, historyController_1.getHistoryStats);
exports.default = router;
