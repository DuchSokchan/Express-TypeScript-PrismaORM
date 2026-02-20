// Admin Middleware
import type { Request, Response, NextFunction } from 'express';
import { UnauthorizedException } from '../exceptions/unauthorized';
import { ErrorCode } from '../exceptions/HttpException';
import { UserRole } from '@prisma/client';

export const adminMiddleware = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userRole = req.user?.role;
        
        // Check if user has admin privileges (ADMIN or OWNER)
        if (userRole === UserRole.ADMIN || userRole === UserRole.OWNER) {
            next();
        } else {
            // User is not admin, throw unauthorized error
            throw new UnauthorizedException('Admin access required', ErrorCode.UNAUTHORIZED);
        }
    } catch (error) {
        next(error);
    }
};
