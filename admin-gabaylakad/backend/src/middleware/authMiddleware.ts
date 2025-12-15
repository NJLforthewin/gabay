import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Explicitly extend the Express Request interface
export interface AuthRequest extends Request {
    user?: {
        userId: number | string;
        email: string;
        userType: string;
        isSystemAdmin: number | boolean;
    };
}

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
    // Cast to string safely to avoid type errors if headers are undefined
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
        console.log(`❌ [auth] No user object found in request for ${req.method} ${req.path}`);
        return res.status(401).json({ message: 'Authentication required' });
    }

    if (req.user.userType !== 'super_admin' || !req.user.isSystemAdmin) {
        console.log(`❌ [auth] Admin access denied - user ${req.user.userId} is ${req.user.userType} (isSystemAdmin: ${req.user.isSystemAdmin})`);
        return res.status(403).json({ message: 'Admin access required' });
    }
    
    console.log(`✓ [auth] Admin access granted for user ${req.user.userId} - ${req.method} ${req.path}`);
    next();
};