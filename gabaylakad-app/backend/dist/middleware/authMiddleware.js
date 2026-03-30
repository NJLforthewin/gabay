"use strict";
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
exports.checkRole = exports.authenticateToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const redisClient_1 = __importDefault(require("../utils/redisClient"));
const db_1 = require("../utils/db");
// Verify JWT_SECRET is configured at startup
const secretKey = process.env.JWT_SECRET;
if (!secretKey) {
    console.error('❌ [auth] JWT_SECRET not configured in environment variables - authentication will fail');
}
const authenticateToken = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    const rawAuthHeader = req.headers["authorization"];
    const token = rawAuthHeader === null || rawAuthHeader === void 0 ? void 0 : rawAuthHeader.split(" ")[1];
    const requestPath = req.path;
    const requestMethod = req.method;
    if (!token) {
        const now = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.log(`${now} [WARN]: ❌ [server]: Missing authentication token`);
        return res
            .status(401)
            .json({ message: "Unauthorized: No token provided" });
    }
    try {
        // Check if token is blacklisted (Redis optional)
        let isBlacklisted = false;
        try {
            isBlacklisted = !!(yield redisClient_1.default.get(`bl:${token}`));
        }
        catch (redisErr) {
            // Redis not available - proceed without blacklist check
            // Tokens will expire naturally anyway
        }
        if (isBlacklisted) {
            return res
                .status(403)
                .json({ message: "Unauthorized: Token is blacklisted" });
        }
    }
    catch (err) {
        return res.status(500).json({
            message: "Internal server error",
        });
    }
    // Ensure JWT_SECRET is configured
    if (!secretKey) {
        return res.status(500).json({ message: "Internal server error: Server not properly configured" });
    }
    jsonwebtoken_1.default.verify(token, secretKey, (err, user) => __awaiter(void 0, void 0, void 0, function* () {
        if (err) {
            const now = new Date().toLocaleString('en-US', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
            console.log(`${now} [WARN]: ❌ [server]: Token verification failed`);
            return res.status(403).json({
                message: "Unauthorized: Invalid or expired token"
            });
        }
        // Verify user has required fields
        if (!user || !user.userId) {
            const now = new Date().toLocaleString('en-US', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
            console.log(`${now} [WARN]: ❌ [server]: Invalid token payload - missing userId`);
            return res.status(403).json({
                message: "Unauthorized: Invalid token"
            });
        }
        // Check if user account is still active and not deleted
        try {
            const [userRows] = yield (0, db_1.query)('SELECT is_active, deleted_at FROM "user" WHERE user_id = $1', [user.userId]);
            if (!userRows || userRows.length === 0) {
                return res.status(404).json({ message: "User not found" });
            }
            const userData = userRows[0];
            // Check if user is deactivated
            if (userData.is_active === 0) {
                const now = new Date().toLocaleString('en-US', {
                    year: 'numeric', month: '2-digit', day: '2-digit',
                    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
                });
                console.log(`${now} [WARN]: ⚠️ [server]: Request from deactivated user ${user.userId}`);
                return res.status(403).json({ message: "Account deactivated" });
            }
            // Check if user is deleted
            if (userData.deleted_at !== null) {
                const now = new Date().toLocaleString('en-US', {
                    year: 'numeric', month: '2-digit', day: '2-digit',
                    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
                });
                console.log(`${now} [WARN]: ⚠️ [server]: Request from deleted user ${user.userId}`);
                return res.status(410).json({ message: "Account deleted" });
            }
        }
        catch (dbErr) {
            console.error('Error checking user status:', dbErr);
            return res.status(500).json({ message: "Internal server error" });
        }
        req.user = user;
        const now = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.log(`${now} [INFO]: ✓ [server]: Request authenticated`);
        const newToken = jsonwebtoken_1.default.sign({ userId: user.userId, email: user.email, userType: user.userType, isSystemAdmin: user.isSystemAdmin }, secretKey, { expiresIn: "10m" });
        res.setHeader("X-Refreshed-Token", newToken);
        next();
    }));
});
exports.authenticateToken = authenticateToken;
const checkRole = (roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.sendStatus(403);
        }
        next();
    };
};
exports.checkRole = checkRole;
