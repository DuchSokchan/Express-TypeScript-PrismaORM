import { hashSync, compareSync } from 'bcrypt';
import jwt from 'jsonwebtoken';
import prismaClient from '../index';
import { BadRequestException } from '../exceptions/bad-request';
import { ErrorCode } from '../exceptions/HttpException';
import { NotFoundException } from '../exceptions/not-found';
import { UnauthorizedException } from '../exceptions';
import { UserRole } from '@prisma/client';

export class AuthService {
  // Signup business logic
  static async signup(username: string, email: string, password: string, role?: string) {
    // Check if user already exists
    const existingUser = await prismaClient.user.findFirst({
      where: { email }
    });
    
    if (existingUser) {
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

    // Hash password
    const hashedPassword = hashSync(password, 10);
    
    // Create user
    const user = await prismaClient.user.create({
      data: {
        username,
        email,
        password: hashedPassword,
        role: userRole
      },
    });

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    };
  }

  // Login business logic
  static async login(email: string, password: string) {
    // Find user by email
    const user = await prismaClient.user.findFirst({
      where: { email }
    });

    // Check if user exists
    if (!user) {
      throw new NotFoundException('User not found', ErrorCode.USER_NOT_FOUND);
    }

    // Verify password
    if (!compareSync(password, user.password)) {
      throw new BadRequestException('Incorrect password', ErrorCode.INCORRECT_PASSWORD);
    }

    // Generate JWT token
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, { expiresIn: '1d' });
    
    return { user, token };
  }

  // Refresh token business logic
  static async refreshToken(refreshToken: string) {
    if (!refreshToken) {
      throw new UnauthorizedException('No refresh token provided', ErrorCode.UNAUTHORIZED);
    }

    // Verify the Refresh Token
    let payload: any;
    try {
      payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET!) as any;
    } catch (err) {
      throw new UnauthorizedException('Invalid refresh token', ErrorCode.UNAUTHORIZED);
    }

    // Find user (Just check if they still exist)
    const user = await prismaClient.user.findUnique({ 
        where: { id: payload.userId } 
    });

    if (!user) {
      throw new UnauthorizedException('User no longer exists', ErrorCode.UNAUTHORIZED);
    }

    // Generate a NEW Access Token
    const accessToken = jwt.sign(
      { userId: user.id }, 
      process.env.JWT_SECRET!, 
      { expiresIn: '1d' }
    );

    // Generate a NEW Refresh Token (Rotation)
    const newRefreshToken = jwt.sign(
      { userId: user.id }, 
      process.env.JWT_REFRESH_SECRET!, 
      { expiresIn: '7d' }
    );

    return { accessToken, refreshToken: newRefreshToken, user };
  }

  // Validate user role
  static validateUserRole(role: string): UserRole {
    const validRoles: UserRole[] = ['OWNER' as UserRole, 'ADMIN' as UserRole, 'USER' as UserRole];
    if (!validRoles.includes(role as UserRole)) {
      throw new BadRequestException('Invalid role. Must be OWNER, ADMIN, or USER', ErrorCode.INVALID_INPUT);
    }
    return role as UserRole;
  }

  // Check if user has sufficient permissions
  static hasPermission(userRole: UserRole, requiredRole: UserRole): boolean {
    const roleHierarchy = {
      [UserRole.OWNER]: 3,
      [UserRole.ADMIN]: 2,
      [UserRole.USER]: 1
    };
    
    return roleHierarchy[userRole] >= roleHierarchy[requiredRole];
  }
}
