"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authMiddleware_1 = require("../middleware/authMiddleware");
const locationController_1 = require("../controllers/locationController");
const router = (0, express_1.Router)();
// Device POST endpoint - allows both user and device tokens
router.post('/', authMiddleware_1.authenticateToken, locationController_1.createLocation);
// User GET endpoints - requires user token
router.get('/', authMiddleware_1.authenticateToken, locationController_1.getAllLocations);
router.get('/history/serial/:serial_number', authMiddleware_1.authenticateToken, locationController_1.getLocationHistoryBySerial);
router.get('/:id', authMiddleware_1.authenticateToken, locationController_1.getLocationById);
router.put('/:id', authMiddleware_1.authenticateToken, locationController_1.updateLocation);
router.delete('/:id', authMiddleware_1.authenticateToken, locationController_1.deleteLocation);
router.get('/history/:device_id', authMiddleware_1.authenticateToken, locationController_1.getLocationHistory);
exports.default = router;
