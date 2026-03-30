import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import redisClient from "../utils/redisClient";
import { query } from "../utils/db";

export type AuthRequest = Request & {
    user?: any;
};

// Verify JWT_SECRET is configured at startup
const secretKey = process.env.JWT_SECRET;
if (!secretKey) {
    console.error('❌ [auth] JWT_SECRET not configured in environment variables - authentication will fail');
}

export const authenticateToken = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
) => {
    const rawAuthHeader = req.headers["authorization"];
    const token = rawAuthHeader?.split(" ")[1];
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
            isBlacklisted = !!(await redisClient.get(`bl:${token}`));
        } catch (redisErr) {
            // Redis not available - proceed without blacklist check
            // Tokens will expire naturally anyway
        }
        
        if (isBlacklisted) {
            return res
                .status(403)
                .json({ message: "Unauthorized: Token is blacklisted" });
        }
    } catch (err) {
        return res.status(500).json({
            message: "Internal server error",
        });
    }

    // Ensure JWT_SECRET is configured
    if (!secretKey) {
        return res.status(500).json({ message: "Internal server error: Server not properly configured" });
    }

    jwt.verify(token, secretKey, async (err: any, user: any) => {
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
            const [userRows] = await query('SELECT is_active, deleted_at FROM "user" WHERE user_id = $1', [user.userId]);
            if (!userRows || userRows.length === 0) {
                return res.status(404).json({ message: "User not found" });
            }

            const userData = userRows[0] as any;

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
        } catch (dbErr) {
            console.error('Error checking user status:', dbErr);
            return res.status(500).json({ message: "Internal server error" });
        }

        req.user = user;
        const now = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.log(`${now} [INFO]: ✓ [server]: Request authenticated`);

        const newToken = jwt.sign(
            { userId: user.userId, email: user.email, userType: user.userType, isSystemAdmin: user.isSystemAdmin },
            secretKey,
            { expiresIn: "10m" }
        );

        res.setHeader("X-Refreshed-Token", newToken);

        next();
    });
};

export const checkRole = (roles: string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.sendStatus(403);
        }
        next();
    };
};
