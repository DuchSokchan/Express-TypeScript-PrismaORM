// middleware auth to protect routes
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
// import { HttpException } from '../exceptions/root.js';
import { ErrorCode } from '../exceptions/HttpException';
import { UnauthorizedException } from '../exceptions/unauthorized';
import prismaClient from '../index';
import { User } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
    // 1 - extract token from header
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    // 2 - check if token present, throw error of unauthorized
    if (!token) {
        // We pass the error to next() so your global error handler can deal with it
        return next(new UnauthorizedException('Unauthorized', ErrorCode.UNAUTHORIZED, null));
    }
    try {
        // 3 if token is present verify it 
        const payload: any = jwt.verify(token, process.env.JWT_SECRET!);
        const user = await prismaClient.user.findFirst({
            where: {
                id: parseInt(payload.userId)
            }
        });
        if (!user){
           return  next(new UnauthorizedException('Unauthorized', ErrorCode.UNAUTHORIZED, null));
        }
        req.user = user;
        next();
    } catch (error) {
        // We pass the error to next() so your global error handler can deal with it
        return next(new UnauthorizedException('Unauthorized', ErrorCode.UNAUTHORIZED, null));
    }
};
export default authMiddleware;
