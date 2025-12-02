"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authMiddleware_1 = require("../middleware/authMiddleware");
const batteryController_1 = require("../controllers/batteryController");
const router = (0, express_1.Router)();
router.get('/', authMiddleware_1.authenticateToken, batteryController_1.getAllBatteries);
router.get('/:id', authMiddleware_1.authenticateToken, batteryController_1.getBatteryById);
router.post('/', authMiddleware_1.authenticateToken, batteryController_1.createBattery);
router.put('/:id', authMiddleware_1.authenticateToken, batteryController_1.updateBattery);
router.delete('/:id', authMiddleware_1.authenticateToken, batteryController_1.deleteBattery);
// ✅ OPTION A: New dedicated endpoint for Arduino/ESP32 device battery logging (no auth)
router.post('/status/log', batteryController_1.logBatteryStatus);
exports.default = router;
