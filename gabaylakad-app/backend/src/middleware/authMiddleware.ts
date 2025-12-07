import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import redisClient from "../utils/redisClient";

export type AuthRequest = Request & {
    user?: any;
};

const secretKey = process.env.JWT_SECRET || "your_secret_key";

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

    jwt.verify(token, secretKey, (err: any, user: any) => {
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

        req.user = user;
        const now = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.log(`${now} [INFO]: ✓ [server]: Request authenticated`);

        const newToken = jwt.sign(
            { userId: user.userId, email: user.email },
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
