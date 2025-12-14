import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initializeDatabase } from './utils/db';
import adminRoutes from './routes/adminRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint (no auth required)
app.get('/health', (req: Request, res: Response) => {
    return res.status(200).json({ 
        message: 'Admin backend is running',
        timestamp: new Date().toISOString()
    });
});

// Admin API routes (all protected with requireAdmin middleware)
app.use('/api/admin', adminRoutes);

// 404 handler
app.use((req: Request, res: Response) => {
    return res.status(404).json({ message: 'Endpoint not found' });
});

// Initialize database and start server
async function startServer() {
    try {
        // Initialize database connection pool
        await initializeDatabase();
        console.log('✓ [admin] Database initialized');

        // Start Express server
        app.listen(PORT, () => {
            console.log(`⚡ [admin] Server running on port ${PORT}`);
            const env = process.env.NODE_ENV || 'development';
            const baseUrl = env === 'production' 
                ? 'https://gabay-admin-backend.onrender.com'
                : `http://localhost:${PORT}`;
            console.log(`📋 [admin] Admin routes at ${baseUrl}/api/admin`);
        });
    } catch (error) {
        console.error('❌ [admin] Failed to start server:', error);
        process.exit(1);
    }
}

startServer();

export default app;
