import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// 1. EXTEND the standard Request interface
export interface AuthRequest extends Request {
    user?: {
        userId: number | string;
        email: string;
        userType: string;
        isSystemAdmin: number | boolean;
    };
}

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
    // 2. Cast headers safely
    const authHeader = req.headers['authorization'] as string | undefined;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        console.log(`❌ [auth] No token provided for ${req.method} ${req.path}`);
        return res.status(401).json({ message: 'No token provided' });
    }

    try {
        const decoded: any = jwt.verify(token, process.env.JWT_SECRET || 'your_secret_key');
        req.user = {
            userId: decoded.userId,
            email: decoded.email,
            userType: decoded.userType || 'caregiver',
            isSystemAdmin: decoded.isSystemAdmin || 0
        };
        console.log(`✓ [auth] Token verified for user ${decoded.userId} - ${req.method} ${req.path}`);
        next();
    } catch (error: any) {
        console.error(`❌ [auth] Token verification failed: ${error.message} for ${req.method} ${req.path}`);
        return res.status(401).json({ message: 'Invalid or expired token' });
    }
};

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
        return res.status(401).json({ message: 'Authentication required' });
    }

    if (req.user.userType !== 'super_admin' || !req.user.isSystemAdmin) {
        return res.status(403).json({ message: 'Admin access required' });
    }
    
    next();
};