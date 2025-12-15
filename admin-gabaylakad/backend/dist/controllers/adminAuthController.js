"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminLogin = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
// Hardcoded admin credentials (for now - can be moved to database later)
const ADMIN_CREDENTIALS = {
    username: 'admin',
    password: 'admin123'
};
const adminLogin = (req, res) => {
    const { username, password } = req.body;
    // Validate input
    if (!username || !password) {
        return res.status(400).json({ message: 'Username and password are required' });
    }
    // Check credentials
    if (username !== ADMIN_CREDENTIALS.username || password !== ADMIN_CREDENTIALS.password) {
        console.log(`[auth] Failed login attempt: invalid credentials for ${username}`);
        return res.status(401).json({ message: 'Invalid credentials' });
    }
    try {
        // Generate JWT token with 24 hour expiration
        const token = jsonwebtoken_1.default.sign({
            userId: '001',
            email: 'admin@gabaylakad.local',
            userType: 'super_admin',
            isSystemAdmin: 1
        }, process.env.JWT_SECRET || '74a72d5ce25b42f476ffc131749119e3ba4a0640cbba03ad399e48e97a772a1b', { expiresIn: '24h' });
        const user = {
            userId: '001',
            username: 'admin',
            email: 'admin@gabaylakad.local',
            userType: 'super_admin',
            isSystemAdmin: true
        };
        console.log(`✓ [auth] Admin logged in successfully at ${new Date().toISOString()}`);
        return res.status(200).json({
            message: 'Login successful',
            token,
            user
        });
    }
    catch (error) {
        console.error('❌ [auth] Login error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};
exports.adminLogin = adminLogin;
