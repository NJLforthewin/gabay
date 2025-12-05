"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authController_1 = require("../controllers/authController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)();
router.post('/login', authController_1.login);
router.post('/refresh-token', authController_1.handleRefreshToken);
router.post('/logout', authController_1.logout);
router.post('/register', authController_1.register);
router.post('/verify', authController_1.verifyEmail);
router.post('/check-device', authController_1.checkDevice);
router.post('/forgot-password', authController_1.forgotPassword);
router.post('/reset-password', authController_1.resetPassword);
router.post('/change-password', authMiddleware_1.authenticateToken, authController_1.changePassword);
router.get('/test-verification-code', authController_1.getTestVerificationCode); // Development only
exports.default = router;
