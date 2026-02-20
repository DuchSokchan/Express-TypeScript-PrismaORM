import prismaClient from "../index";
import { NotFoundException, UnauthorizedException } from '../exceptions';
import { ErrorCode } from '../exceptions/HttpException';
import { hashSync } from 'bcrypt';
import { UserRole } from '@prisma/client';

export class UserService {
  // Get all users with pagination
  static async getAllUsers(page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;
    const count = await prismaClient.user.count();
    
    const users = await prismaClient.user.findMany({
      skip,
      take: limit,
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        defaultShippingAddressId: true,
        defaultBillingAddressId: true,
      },
      orderBy: { createdAt: 'desc' }
    });

    return { users, count, page, limit };
  }

  // Get user by ID with detailed information
  static async getUserById(id: number) {
    const user = await prismaClient.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        defaultShippingAddressId: true,
        defaultBillingAddressId: true,
        addresses: true,
      }
    });

    if (!user) {
      throw new NotFoundException('User not found', ErrorCode.USER_NOT_FOUND);
    }

    return user;
  }

  // Update user information
  static async updateUser(id: number, updateData: { username?: string; email?: string; role?: string; isActive?: boolean }) {
    // Check if user exists
    const existingUser = await prismaClient.user.findUnique({
      where: { id }
    });

    if (!existingUser) {
      throw new NotFoundException('User not found', ErrorCode.USER_NOT_FOUND);
    }

    // Validate role if provided
    let validatedRole = existingUser.role;
    if (updateData.role) {
      const validRoles: UserRole[] = ['OWNER' as UserRole, 'ADMIN' as UserRole, 'USER' as UserRole];
      if (!validRoles.includes(updateData.role as UserRole)) {
        throw new UnauthorizedException('Invalid role. Must be OWNER, ADMIN, or USER', ErrorCode.INVALID_INPUT);
      }
      validatedRole = updateData.role as UserRole;
    }

    // Check if email is already taken (if updating email)
    if (updateData.email && updateData.email !== existingUser.email) {
      const emailExists = await prismaClient.user.findFirst({
        where: { email: updateData.email }
      });
      
      if (emailExists) {
        throw new UnauthorizedException('Email already exists', ErrorCode.USER_ALREADY_EXISTS);
      }
    }

    const updatedUser = await prismaClient.user.update({
      where: { id },
      data: {
        username: updateData.username || existingUser.username,
        email: updateData.email || existingUser.email,
        role: validatedRole,
        isActive: updateData.isActive !== undefined ? updateData.isActive : existingUser.isActive
      },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true
      }
    });

    return updatedUser;
  }

  // Deactivate user
  static async deactivateUser(id: number, currentUserId: number) {
    // Check if user exists
    const existingUser = await prismaClient.user.findUnique({
      where: { id }
    });

    if (!existingUser) {
      throw new NotFoundException('User not found', ErrorCode.USER_NOT_FOUND);
    }

    // Prevent deactivating yourself
    if (id === currentUserId) {
      throw new UnauthorizedException('Cannot deactivate your own account', ErrorCode.UNAUTHORIZED);
    }

    const deactivatedUser = await prismaClient.user.update({
      where: { id },
      data: { isActive: false },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        isActive: true,
        updatedAt: true
      }
    });

    return deactivatedUser;
  }

  // Reset user password
  static async resetUserPassword(id: number, newPassword: string) {
    if (!newPassword || newPassword.length < 6) {
      throw new NotFoundException('Password must be at least 6 characters', ErrorCode.INVALID_INPUT);
    }

    // Check if user exists
    const existingUser = await prismaClient.user.findUnique({
      where: { id }
    });

    if (!existingUser) {
      throw new NotFoundException('User not found', ErrorCode.USER_NOT_FOUND);
    }

    // Hash new password
    const hashedPassword = hashSync(newPassword, 10);

    const updatedUser = await prismaClient.user.update({
      where: { id },
      data: { password: hashedPassword },
      select: {
        id: true,
        username: true,
        email: true,
        updatedAt: true
      }
    });

    return updatedUser;
  }

  // Check if user has admin or owner privileges
  static hasAdminPrivileges(userRole: UserRole): boolean {
    return userRole === UserRole.ADMIN || userRole === UserRole.OWNER;
  }

  // Validate user ID
  static validateUserId(id: string | string[]): number {
    const idString = Array.isArray(id) ? (id[0] || '') : id || '';
    const userId = parseInt(idString);
    
    if (isNaN(userId)) {
      throw new NotFoundException('Invalid user ID', ErrorCode.USER_NOT_FOUND);
    }
    
    return userId;
  }

  // Get user statistics
  static async getUserStats() {
    const totalUsers = await prismaClient.user.count();
    const activeUsers = await prismaClient.user.count({
      where: { isActive: true }
    });
    const usersByRole = await prismaClient.user.groupBy({
      by: ['role'],
      _count: {
        role: true
      }
    });

    return {
      totalUsers,
      activeUsers,
      inactiveUsers: totalUsers - activeUsers,
      usersByRole: usersByRole.reduce((acc, item) => {
        acc[item.role] = item._count.role;
        return acc;
      }, {} as Record<string, number>)
    };
  }
}
