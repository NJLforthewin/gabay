"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminLogin = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const adminLogin = (req, res) => {
    const { username, password } = req.body;
    // Validate input
    if (!username || !password) {
        return res.status(400).json({ message: 'Username and password are required' });
    }
    // Get admin credentials from environment variables
    const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
    const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
    // Check if credentials are configured
    if (!ADMIN_USERNAME || !ADMIN_PASSWORD) {
        console.error('❌ [admin-auth] Admin credentials not configured in environment variables');
        return res.status(500).json({ message: 'Server configuration error' });
    }
    // Check credentials
    if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
        return res.status(401).json({ message: 'Invalid credentials' });
    }
    try {
        // Generate JWT token with 24 hour expiration
        const token = jsonwebtoken_1.default.sign({
            userId: '001',
            email: 'admin@gabaylakad.local',
            userType: 'super_admin',
            isSystemAdmin: 1
        }, process.env.JWT_SECRET, { expiresIn: '24h' });
        const user = {
            userId: '001',
            username: 'admin',
            email: 'admin@gabaylakad.local',
            userType: 'super_admin',
            isSystemAdmin: true
        };
        return res.status(200).json({
            message: 'Login successful',
            token,
            user
        });
    }
    catch (error) {
        return res.status(500).json({ message: 'Internal server error' });
    }
};
exports.adminLogin = adminLogin;
