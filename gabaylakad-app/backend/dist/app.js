"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const cors_1 = __importDefault(require("cors"));
const morgan_1 = __importDefault(require("morgan"));
const dbModule = __importStar(require("./utils/db"));
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const mainRoutes_1 = __importDefault(require("./routes/mainRoutes"));
const deviceRoutes_1 = __importDefault(require("./routes/deviceRoutes"));
const alertRoutes_1 = __importDefault(require("./routes/alertRoutes"));
const batteryRoutes_1 = __importDefault(require("./routes/batteryRoutes"));
const reflectorRoutes_1 = __importDefault(require("./routes/reflectorRoutes"));
const locationRoutes_1 = __importDefault(require("./routes/locationRoutes"));
const dashboardRoutes_1 = __importDefault(require("./routes/dashboardRoutes"));
const sensorRoutes_1 = __importDefault(require("./routes/sensorRoutes"));
const legalRoutes_1 = __importDefault(require("./routes/legalRoutes"));
const activityRoutes_1 = __importDefault(require("./routes/activityRoutes"));
const historyRoutes_1 = __importDefault(require("./routes/historyRoutes"));
const waterRoutes_1 = __importDefault(require("./routes/waterRoutes"));
const app = (0, express_1.default)();
// Parse allowed CORS origins from environment variable
const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim())
    : [
        process.env.FRONTEND_ORIGIN || 'http://localhost:3000',
        process.env.ADMIN_FRONTEND_URL || 'http://localhost:3001'
    ];
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        }
        else {
            callback(new Error('CORS not allowed'));
        }
    },
    credentials: true,
    exposedHeaders: ['X-Refreshed-Token']
}));
app.use(express_1.default.json());
// Custom Morgan format: "YYYY-MM-DD HH:MM:SS [LEVEL]: EMOJI [server]: METHOD /path STATUS"
app.use((0, morgan_1.default)((tokens, req, res) => {
    const now = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    const method = tokens.method(req, res);
    const url = tokens.url(req, res);
    const status = tokens.status(req, res);
    const emoji = status.startsWith('2') ? '✓' : status.startsWith('3') ? '➡️' : status.startsWith('4') ? '⚠️' : '❌';
    const level = status.startsWith('2') || status.startsWith('3') ? 'INFO' : 'WARN';
    return `${now} [${level}]: ${emoji} [server]: ${method} ${url} ${status}`;
}));
const http_1 = require("http");
const socket_io_1 = require("socket.io");
const server = (0, http_1.createServer)(app);
const io = new socket_io_1.Server(server, {
    cors: {
        origin: allowedOrigins,
        methods: ['GET', 'POST'],
        credentials: true
    }
});
io.on('connection', (socket) => {
    const now = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    console.log(`${now} [INFO]: 🔗 [server]: Socket.IO client connected`);
    socket.on('error', (err) => {
        const errorTime = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.error(`${errorTime} [ERROR]: ❌ [server]: Socket.IO client error`);
    });
    socket.on('disconnect', (reason) => {
        const disconTime = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.log(`${disconTime} [INFO]: 🔌 [server]: Socket.IO client disconnected`);
    });
});
app.set('io', io);
app.use((req, res, next) => {
    if (req.path.startsWith('/socket.io')) {
        return next();
    }
    next();
});
app.get('/api/status', (req, res) => {
    res.json({
        status: dbModule.isDbConnected() ? 'online' : 'offline',
        timestamp: new Date().toISOString()
    });
});
app.post('/api/log', (req, res) => {
    var _a;
    const msg = ((_a = req.body) === null || _a === void 0 ? void 0 : _a.message) || '[Frontend] No message';
    console.log('[FRONTEND LOG]', msg);
    res.status(200).json({ status: 'ok' });
});
app.use('/api/auth', authRoutes_1.default);
app.use('/api/devices', deviceRoutes_1.default);
app.use('/api/alerts', alertRoutes_1.default);
app.use('/api/batteries', batteryRoutes_1.default);
app.use('/api/reflectors', reflectorRoutes_1.default);
app.use('/api/sensor', sensorRoutes_1.default);
app.use('/api/location', locationRoutes_1.default);
app.use('/api/activity', activityRoutes_1.default);
app.use('/api/locations', locationRoutes_1.default);
app.use('/api/water', waterRoutes_1.default);
app.use('/api/dashboard', dashboardRoutes_1.default);
app.use('/api/dashboard/sensor', sensorRoutes_1.default);
app.use('/api/history', historyRoutes_1.default);
app.use('/api/legal', legalRoutes_1.default);
app.use('/api', mainRoutes_1.default);
app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok', message: 'API is running' });
});
app.get('/api/health/db', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const result = yield dbModule.query('SELECT 1 AS test');
        res.status(200).json({
            status: 'ok',
            message: 'Database connection successful',
            host: process.env.DB_HOST,
            database: process.env.DB_NAME
        });
    }
    catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        const code = (error === null || error === void 0 ? void 0 : error.code) || 'UNKNOWN';
        // Distinguish between connection errors and query errors
        let diagnosis = 'Unknown error';
        if (code === 'ETIMEDOUT') {
            diagnosis = 'Timeout: Database host unreachable. Check firewall rules and database host IP.';
        }
        else if (code === 'ECONNREFUSED') {
            diagnosis = 'Connection refused: Database service may be down or not listening.';
        }
        else if (code === 'ENOTFOUND') {
            diagnosis = 'Host not found: Check database hostname configuration.';
        }
        else if (code === 'ER_ACCESS_DENIED_ERROR') {
            diagnosis = 'Authentication failed: Check database credentials.';
        }
        else if (code === 'ER_BAD_DB_ERROR') {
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
}));
app.get('/api/diagnostics/network', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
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
    socket.once('error', (err) => {
        socket.destroy();
        let diagnosis = 'Unknown connection error';
        if (err.code === 'ETIMEDOUT') {
            diagnosis = 'Timeout: Host unreachable or firewall blocking';
        }
        else if (err.code === 'ECONNREFUSED') {
            diagnosis = 'Connection refused: Port may not be open';
        }
        else if (err.code === 'ENOTFOUND') {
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
}));
app.use((err, req, res, next) => {
    const errorTime = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    console.error(`${errorTime} [ERROR]: ❌ [server]: ${err.message || 'Internal Server Error'}`);
    res.status(err.status || 500).json({
        message: err.message || 'Internal Server Error',
        error: process.env.NODE_ENV === 'development' ? err : {}
    });
});
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    const startTime = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    console.log(`${startTime} [INFO]: ⚡ [server]: Express + Socket.IO server running on port ${PORT}`);
});
process.on('uncaughtException', (err) => {
    const exceptionTime = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    console.error(`${exceptionTime} [ERROR]: 🔥 [server]: Uncaught exception - ${err.message}`);
});
process.on('unhandledRejection', (reason, promise) => {
    const rejectionTime = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    console.error(`${rejectionTime} [ERROR]: 🔥 [server]: Unhandled rejection`);
});
