import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// 1. Define the User object structure for reuse
export interface AuthUser {
    userId: number | string;
    email: string;
    userType: string;
    isSystemAdmin: number | boolean;
}

// 2. Properly extend the Express Request interface
// This ensures req.params, req.query, and req.body are inherited
export interface AuthRequest extends Request {
    user?: AuthUser;
}

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
    // Accessing headers - casting to string to avoid type errors
    const authHeader = req.headers['authorization'];
    const token = authHeader && (authHeader as string).split(' ')[1];

    if (!token) {
        // req.method and req.path exist because we EXTENDED Request
        console.log(`❌ [auth] No token provided for ${req.method} ${req.path}`);
        return res.status(401).json({ message: 'No token provided' });
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
        console.error('❌ [auth] JWT_SECRET not configured in environment variables');
        return res.status(500).json({ message: 'Server configuration error' });
    }

    try {
        // Define what the decoded token looks like to avoid 'any'
        const decoded = jwt.verify(token, jwtSecret) as AuthUser;
        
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

    // Check both for safety
    const isAdmin = req.user.userType === 'super_admin' || req.user.isSystemAdmin;

    if (!isAdmin) {
        return res.status(403).json({ message: 'Admin access required' });
    }
    
    next();
};