import express, { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
dotenv.config();
import cors from 'cors';
import morgan from 'morgan';
import * as dbModule from './utils/db';
import authRoutes from './routes/authRoutes';
import mainRoutes from './routes/mainRoutes';
import deviceRoutes from './routes/deviceRoutes';
import alertRoutes from './routes/alertRoutes';
import batteryRoutes from './routes/batteryRoutes';
import reflectorRoutes from './routes/reflectorRoutes';
import locationRoutes from './routes/locationRoutes';
import dashboardRoutes from './routes/dashboardRoutes';
import sensorRoutes from './routes/sensorRoutes';
import legalRoutes from './routes/legalRoutes';
import activityRoutes from './routes/activityRoutes';
import historyRoutes from './routes/historyRoutes';
import waterRoutes from './routes/waterRoutes';

const app = express();
const allowedOrigins = [
  process.env.FRONTEND_ORIGIN || 'http://localhost:3000',
  'https://gabaylakad.online',  // Your real domain
  'https://www.gabaylakad.online',  // www version
  'http://localhost:3000'  // Development
];
app.use(cors({ 
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('CORS not allowed'));
    }
  },
  credentials: true, 
  exposedHeaders: ['X-Refreshed-Token'] 
}));
app.use(express.json());
app.use(morgan(':date[iso] :method :url :status :response-time ms'));
import { createServer } from 'http';
import { Server } from 'socket.io';
const server = createServer(app);
const io = new Server(server, {
    cors: {
        origin: allowedOrigins,
        methods: ['GET', 'POST'],
        credentials: true
    }
});
io.on('connection', (socket) => {
    console.log('Socket.IO client connected:', socket.id);
    socket.on('error', (err) => {
        console.error('[Socket.IO] Client error:', err);
    });
    socket.on('disconnect', (reason) => {
        console.log(`[Socket.IO] Client disconnected: ${socket.id}, reason: ${reason}`);
    });
});
app.set('io', io);

app.use((req, res, next) => {
    if (req.path.startsWith('/socket.io')) {
        return next();
    }
    next();
});

app.get('/api/status', (req: Request, res: Response) => {
    res.json({
        status: dbModule.isDbConnected() ? 'online' : 'offline',
        timestamp: new Date().toISOString()
    });
});

app.post('/api/log', (req: Request, res: Response) => {
    const msg = req.body?.message || '[Frontend] No message';
    console.log('[FRONTEND LOG]', msg);
    res.status(200).json({ status: 'ok' });
});
app.use('/api/auth', authRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/batteries', batteryRoutes);
app.use('/api/reflectors', reflectorRoutes);
app.use('/api/sensor', sensorRoutes);
app.use('/api/location', locationRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/water', waterRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/dashboard/sensor', sensorRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/legal', legalRoutes);
app.use('/api', mainRoutes);

app.get('/api/health', (req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', message: 'API is running' });
});

app.get('/api/health/db', async (req: Request, res: Response) => {
    try {
        const result = await dbModule.query('SELECT 1 AS test');
        res.status(200).json({ 
            status: 'ok', 
            message: 'Database connection successful',
            host: process.env.DB_HOST,
            database: process.env.DB_NAME
        });
    } catch (error: any) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        const code = error?.code || 'UNKNOWN';
        
        // Distinguish between connection errors and query errors
        let diagnosis = 'Unknown error';
        if (code === 'ETIMEDOUT') {
            diagnosis = 'Timeout: Database host unreachable. Check firewall rules and database host IP.';
        } else if (code === 'ECONNREFUSED') {
            diagnosis = 'Connection refused: Database service may be down or not listening.';
        } else if (code === 'ENOTFOUND') {
            diagnosis = 'Host not found: Check database hostname configuration.';
        } else if (code === 'ER_ACCESS_DENIED_ERROR') {
            diagnosis = 'Authentication failed: Check database credentials.';
        } else if (code === 'ER_BAD_DB_ERROR') {
            diagnosis = 'Database not found: Check database name configuration.';
        }
        
        res.status(503).json({ 
            status: 'error',
            message: 'Database connection failed',
            error: errorMsg,
            code,
            diagnosis,
            host: process.env.DB_HOST,
            port: process.env.DB_PORT
        });
    }
});

app.get('/api/diagnostics/network', async (req: Request, res: Response) => {
    const net = require('net');
    const dbHost = process.env.DB_HOST;
    const dbPort = parseInt(process.env.DB_PORT || '3306', 10);
    
    if (!dbHost) {
        return res.status(400).json({ error: 'DB_HOST not configured' });
    }

    const socket = new net.Socket();
    const timeout = 5000; // 5 second timeout
    
    socket.setTimeout(timeout);
    socket.once('connect', () => {
        socket.destroy();
        res.status(200).json({
            status: 'ok',
            message: `TCP connection to ${dbHost}:${dbPort} successful`,
            host: dbHost,
            port: dbPort,
            reachable: true
        });
    });
    
    socket.once('timeout', () => {
        socket.destroy();
        res.status(503).json({
            status: 'error',
            message: `TCP connection to ${dbHost}:${dbPort} timed out after ${timeout}ms`,
            host: dbHost,
            port: dbPort,
            reachable: false,
            diagnosis: 'Firewall may be blocking the connection'
        });
    });
    
    socket.once('error', (err: any) => {
        socket.destroy();
        let diagnosis = 'Unknown connection error';
        if (err.code === 'ETIMEDOUT') {
            diagnosis = 'Timeout: Host unreachable or firewall blocking';
        } else if (err.code === 'ECONNREFUSED') {
            diagnosis = 'Connection refused: Port may not be open';
        } else if (err.code === 'ENOTFOUND') {
            diagnosis = 'Host not found: Check hostname';
        }
        
        res.status(503).json({
            status: 'error',
            message: `TCP connection failed: ${err.message}`,
            code: err.code,
            host: dbHost,
            port: dbPort,
            reachable: false,
            diagnosis
        });
    });
    
    socket.connect(dbPort, dbHost);
});

app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    console.error('Error:', err);
    res.status(err.status || 500).json({
        message: err.message || 'Internal Server Error',
        error: process.env.NODE_ENV === 'development' ? err : {}
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
        console.log(`Express + Socket.IO server running on port ${PORT}`);
});

process.on('uncaughtException', (err) => {
    console.error('[UNCAUGHT EXCEPTION]', err);
});
process.on('unhandledRejection', (reason, promise) => {
    console.error('[UNHANDLED REJECTION]', reason);
});