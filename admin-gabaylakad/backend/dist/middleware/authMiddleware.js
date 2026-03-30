"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAdmin = exports.authenticateToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const authenticateToken = (req, res, next) => {
    // 2. Cast headers safely
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) {
        console.log(`❌ [auth] No token provided for ${req.method} ${req.path}`);
        return res.status(401).json({ message: 'No token provided' });
    }
    // Verify JWT_SECRET is configured
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
        console.error('❌ [auth] JWT_SECRET not configured in environment variables');
        return res.status(500).json({ message: 'Server configuration error' });
    }
    try {
        const decoded = jsonwebtoken_1.default.verify(token, jwtSecret);
        req.user = {
            userId: decoded.userId,
            email: decoded.email,
            userType: decoded.userType || 'caregiver',
            isSystemAdmin: decoded.isSystemAdmin || 0
        };
        console.log(`✓ [auth] Token verified for user ${decoded.userId} - ${req.method} ${req.path}`);
        next();
    }
    catch (error) {
        console.error(`❌ [auth] Token verification failed: ${error.message} for ${req.method} ${req.path}`);
        return res.status(401).json({ message: 'Invalid or expired token' });
    }
};
exports.authenticateToken = authenticateToken;
const requireAdmin = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ message: 'Authentication required' });
    }
    if (req.user.userType !== 'super_admin' || !req.user.isSystemAdmin) {
        return res.status(403).json({ message: 'Admin access required' });
    }
    next();
};
exports.requireAdmin = requireAdmin;
