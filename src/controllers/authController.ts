import type { NextFunction, Request, Response } from 'express';
import { hashSync, compareSync } from 'bcrypt';
import jwt from 'jsonwebtoken';
import prismaClient from '../index';
import { BadRequestException } from '../exceptions/bad-request';
import { ErrorCode } from '../exceptions/HttpException';
import { NotFoundException } from '../exceptions/not-found';
import { UnauthorizedException } from '../exceptions';
import { UserRole } from '@prisma/client';

// Signup function to create a new user
export const signup = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username, email, password, role } = req.body;

    let user = await prismaClient.user.findFirst({
      where: { email }
    });
    if (user) {
      throw new BadRequestException('User already exists', ErrorCode.USER_ALREADY_EXISTS);
    }

    // Validate role if provided (default to USER)
    let userRole: UserRole = UserRole.USER;
    if (role) {
      const validRoles: UserRole[] = ['OWNER' as UserRole, 'ADMIN' as UserRole, 'USER' as UserRole];
      if (!validRoles.includes(role as UserRole)) {
        throw new BadRequestException('Invalid role. Must be OWNER, ADMIN, or USER', ErrorCode.INVALID_INPUT);
      }
      userRole = role as UserRole;
    }

    //Hash password
    const hashedPassword = hashSync(password, 10);
    //Create user
    user = await prismaClient.user.create({
      data: {
        username,
        email,
        password: hashedPassword,
        role: userRole
      },
    });
    res.status(201).json({ message: 'User created successfully', user: { id: user.id, username: user.username, email: user.email, role: user.role } });
  } catch (error) {
    next(error);
  }
};

// Login function to authenticate user and generate JWT token
export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;

    let user = await prismaClient.user.findFirst({
      where: { email }
    });

    // Check if user exists
    if (!user) {
      throw new NotFoundException('User not found', ErrorCode.USER_NOT_FOUND);
    }
    if (!compareSync(password, user.password)) {
      throw new BadRequestException('Incorrect password', ErrorCode.INCORRECT_PASSWORD);
    };
    // Generate JWT token
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, { expiresIn: '1d' });
    res.json({ message: 'Login successful', user, token });
  } catch (error) {
    next(error);
  }
};

// refresh token -> return the logged user
export const refreshToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // 1. Get token from Cookies
    const token = req.cookies.refreshToken;

    if (!token) {
      throw new UnauthorizedException('No refresh token provided', ErrorCode.UNAUTHORIZED);
    }

    // 2. Verify the Refresh Token
    let payload: any;
    try {
      payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET!) as any;
    } catch (err) {
      throw new UnauthorizedException('Invalid refresh token', ErrorCode.UNAUTHORIZED);
    }

    // 3. Find user (Just check if they still exist)
    const user = await prismaClient.user.findUnique({ 
        where: { id: payload.userId } 
    });

    if (!user) {
      throw new UnauthorizedException('User no longer exists', ErrorCode.UNAUTHORIZED);
    }

    // 4. Generate a NEW Access Token
    const accessToken = jwt.sign(
      { userId: user.id }, 
      process.env.JWT_SECRET!, 
      { expiresIn: '15m' }
    );

    // 5. Generate a NEW Refresh Token (Rotation)
    const refreshToken = jwt.sign(
      { userId: user.id }, 
      process.env.JWT_REFRESH_SECRET!, 
      { expiresIn: '7d' }
    );

    // Set the new Cookie
    res.cookie('refreshToken', refreshToken, { 
        httpOnly: true, 
        secure: true, // Only true if using HTTPS
        sameSite: 'strict'
    });

    res.json({ accessToken, user });

  } catch (error) {
    next(error);
  }
};