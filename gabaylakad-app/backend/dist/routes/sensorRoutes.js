"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authMiddleware_1 = require("../middleware/authMiddleware");
const sensorController_1 = require("../controllers/sensorController");
const activityController_1 = require("../controllers/activityController");
const router = (0, express_1.Router)();
router.get('/', authMiddleware_1.authenticateToken, sensorController_1.getSensorData);
// Create sensor log via activity endpoint (emits real-time event)
router.post('/', authMiddleware_1.authenticateToken, activityController_1.createActivityLog);
exports.default = router;
