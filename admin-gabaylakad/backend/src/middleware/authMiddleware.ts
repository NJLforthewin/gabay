import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// 1. This "Augments" the Express Request type globally
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: number | string;
        email: string;
        userType: string;
        isSystemAdmin: number | boolean;
      };
    }
  }
}

// 2. Now 'AuthRequest' is just an alias for Request, 
// but it will ALWAYS include the 'user' property along with params, query, etc.
export type AuthRequest = Request;

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && (authHeader as string).split(' ')[1];

    if (!token) {
        console.log(`❌ [auth] No token provided for ${req.method} ${req.path}`);
        return res.status(401).json({ message: 'No token provided' });
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
        console.error('❌ [auth] JWT_SECRET not configured');
        return res.status(500).json({ message: 'Server configuration error' });
    }

    try {
        const decoded: any = jwt.verify(token, jwtSecret);
        
        // This now works without errors because of the 'declare global' above
        req.user = {
            userId: decoded.userId,
            email: decoded.email,
            userType: decoded.userType || 'caregiver',
            isSystemAdmin: decoded.isSystemAdmin || 0
        };

        console.log(`✓ [auth] Token verified for user ${decoded.userId}`);
        next();
    } catch (error: any) {
        return res.status(401).json({ message: 'Invalid or expired token' });
    }
};

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || (req.user.userType !== 'super_admin' && !req.user.isSystemAdmin)) {
        return res.status(403).json({ message: 'Admin access required' });
    }
    next();
};