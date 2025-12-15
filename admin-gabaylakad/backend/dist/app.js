"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const db_1 = require("./utils/db");
const adminRoutes_1 = __importDefault(require("./routes/adminRoutes"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5001;
// Middleware
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// Health check endpoint (no auth required)
app.get('/health', (req, res) => {
    return res.status(200).json({
        message: 'Admin backend is running',
        timestamp: new Date().toISOString()
    });
});
// Admin API routes (all protected with requireAdmin middleware)
app.use('/api/admin', adminRoutes_1.default);
// 404 handler
app.use((req, res) => {
    return res.status(404).json({ message: 'Endpoint not found' });
});
// Initialize database and start server
async function startServer() {
    try {
        // Initialize database connection pool
        await (0, db_1.initializeDatabase)();
        console.log('✓ [admin] Database initialized');
        // Start Express server
        app.listen(PORT, () => {
            console.log(`⚡ [admin] Server running on port ${PORT}`);
            const env = process.env.NODE_ENV || 'development';
            const baseUrl = env === 'production'
                ? 'https://admin-backend-gabay.onrender.com'
                : `http://localhost:${PORT}`;
            console.log(`📋 [admin] Admin routes at ${baseUrl}/api/admin`);
        });
    }
    catch (error) {
        console.error('❌ [admin] Failed to start server:', error);
        process.exit(1);
    }
}
startServer();
exports.default = app;
