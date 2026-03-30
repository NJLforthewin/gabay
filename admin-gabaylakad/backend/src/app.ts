import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import logger from './utils/logger';
import { initializeDatabase } from './utils/db';
import { initializeDatabaseSchema } from './utils/initializeSchema';
import adminRoutes from './routes/adminRoutes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
const corsOptions = {
    origin: process.env.CORS_ORIGIN || process.env.FRONTEND_ORIGIN || (process.env.NODE_ENV === 'development' ? 'http://localhost:3001' : undefined),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
};
app.use(cors(corsOptions));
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
        logger.info('[admin] Database initialized');

        // Initialize database schema (create missing tables)
        await initializeDatabaseSchema();
        logger.info('[admin] Database schema verified');

        // Start Express server
        app.listen(PORT, () => {
            logger.info(`[admin] Server running on port ${PORT}`);
            const env = process.env.NODE_ENV || 'development';
            const baseUrl = env === 'production' 
                ? 'https://gabay-admin-backend.onrender.com'
                : `http://localhost:${PORT}`;
            logger.info(`[admin] Admin routes at ${baseUrl}/api/admin`);
        });
    } catch (error) {
        logger.error('[admin] Failed to start server:', error);
        process.exit(1);
    }
}

startServer();

export default app;
