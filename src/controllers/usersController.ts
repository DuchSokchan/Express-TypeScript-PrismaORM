// Controller for user management (Admin only)
import type { Request, Response } from "express";
import prismaClient from "../index";
import {
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
} from "../exceptions";
import { ErrorCode } from "../exceptions/HttpException";
import { hashSync } from "bcrypt";
import { UserRole, Address } from "@prisma/client";
import { UpdateAddressSchema } from "../schemas/schemasValidation";
// create address
export const createAddressController = async (req: Request, res: Response) => {
  if (!req.user?.id) {
    throw new NotFoundException(
      "User not authenticated",
      ErrorCode.UNAUTHORIZED,
    );
  }

  const address = await prismaClient.address.create({
    data: {
      ...req.body,
      userId: req.user.id,
    },
  });
  return res.json({ message: "Create address", address });
};

// user can modify their own address
export const getUserAddressesController = async (
  req: Request,
  res: Response,
) => {
  // get all addresses for the authenticated user
  if (!req.user?.id) {
    throw new NotFoundException(
      "User not authenticated",
      ErrorCode.UNAUTHORIZED,
    );
  }

  const addresses = await prismaClient.address.findMany({
    where: {
      userId: req.user.id,
    },
  });

  // Get user's default addresses
  const user = await prismaClient.user.findUnique({
    where: { id: req.user.id },
    select: {
      defaultShippingAddressId: true,
      defaultBillingAddressId: true,
    },
  });

  // Add default address info to each address
  const addressesWithDefaults = addresses.map((address) => ({
    ...address,
    defaultShippingAddress:
      user?.defaultShippingAddressId === address.id ? address.id : null,
    defaultBillingAddress:
      user?.defaultBillingAddressId === address.id ? address.id : null,
  }));

  return res.json({
    message: "Get user addresses",
    addresses: addressesWithDefaults,
  });
};
// get address by id for the authenticated user
export const getAddressByIdController = async (req: Request, res: Response) => {
  // get address by id for the authenticated user
  if (!req.user?.id) {
    throw new NotFoundException(
      "User not authenticated",
      ErrorCode.UNAUTHORIZED,
    );
  }

  const address = await prismaClient.address.findUnique({
    where: {
      id: Number(req.params.id),
      userId: req.user.id,
    },
  });
  return res.json({ message: "Get address by id", address });
};

//Implement update address controller
export const updateAddressController = async (req: Request, res: Response) => {
  try {
    // 1️ Check user authentication
    if (!req.user?.id) {
      throw new NotFoundException(
        "User not authenticated",
        ErrorCode.UNAUTHORIZED,
      );
    }

    const userId = req.user.id;
    const addressId = Number(req.params.id); // Get address ID from URL param

    // 2️ Validate request body
    const validatedData = UpdateAddressSchema.parse(req.body);

    // 3️ Find the address and ensure it belongs to the user
    const existingAddress = await prismaClient.address.findFirst({
      where: {
        id: addressId,
        userId: userId,
      },
    });

    if (!existingAddress) {
      throw new NotFoundException(
        "Address not found",
        ErrorCode.ADDRESS_NOT_FOUND,
      );
    }

    // 4️ Update address fields
    const updatedAddress = await prismaClient.address.update({
      where: { id: addressId },
      data: {
        lineOne: validatedData.lineOne ?? existingAddress.lineOne,
        lineTwo: validatedData.lineTwo ?? existingAddress.lineTwo,
        city: validatedData.city ?? existingAddress.city,
        country: validatedData.country ?? existingAddress.country,
        pinCode: validatedData.pinCode ?? existingAddress.pinCode,
      },
    });

    // 5️ Update default addresses on User if provided
    const userUpdateData: any = {};

    if (validatedData.defaultShippingAddress) {
      // Ensure the defaultShippingAddress belongs to the user
      const shippingAddress = await prismaClient.address.findFirst({
        where: {
          id: validatedData.defaultShippingAddress,
          userId: userId,
        },
      });
      if (!shippingAddress) {
        throw new BadRequestException(
          "Invalid defaultShippingAddress ID",
          ErrorCode.ADDRESS_DOES_NOT_BELONG_TO_USER,
        );
      }
      userUpdateData.defaultShippingAddressId =
        validatedData.defaultShippingAddress;
    }

    if (validatedData.defaultBillingAddress) {
      // Ensure the defaultBillingAddress belongs to the user
      const billingAddress = await prismaClient.address.findFirst({
        where: {
          id: validatedData.defaultBillingAddress,
          userId: userId,
        },
      });
      if (!billingAddress) {
        throw new BadRequestException(
          "Invalid defaultBillingAddress ID",
          ErrorCode.ADDRESS_DOES_NOT_BELONG_TO_USER,
        );
      }
      userUpdateData.defaultBillingAddressId =
        validatedData.defaultBillingAddress;
    }

    if (Object.keys(userUpdateData).length > 0) {
      await prismaClient.user.update({
        where: { id: userId },
        data: userUpdateData,
      });
    }

    // 6️ Return success response
    return res.json({
      success: true,
      message: "Address updated successfully",
      address: updatedAddress,
    });
  } catch (error: any) {
    console.error(error);
    return res.status(400).json({
      success: false,
      message: error.message || "Something went wrong",
      code: error.code || "UNKNOWN_ERROR",
    });
  }
};
/// It's not ready work do next time
export const updateUserDefaultsController = async (
  req: Request,
  res: Response,
) => {
  try {
    // 1 Check user authentication
    if (!req.user?.id) {
      throw new NotFoundException(
        "User not authenticated",
        ErrorCode.UNAUTHORIZED,
      );
    }

    const userId = req.user.id;
    const { defaultShippingAddress, defaultBillingAddress } = req.body;

    const userUpdateData: any = {};

    if (defaultShippingAddress) {
      // Ensure the defaultShippingAddress belongs to the user
      const shippingAddress = await prismaClient.address.findFirst({
        where: {
          id: defaultShippingAddress,
          userId: userId,
        },
      });
      if (!shippingAddress) {
        throw new BadRequestException(
          "Invalid defaultShippingAddress ID",
          ErrorCode.ADDRESS_DOES_NOT_BELONG_TO_USER,
        );
      }
      userUpdateData.defaultShippingAddressId = defaultShippingAddress;
    }

    if (defaultBillingAddress) {
      // Ensure the defaultBillingAddress belongs to the user
      const billingAddress = await prismaClient.address.findFirst({
        where: {
          id: defaultBillingAddress,
          userId: userId,
        },
      });
      if (!billingAddress) {
        throw new BadRequestException(
          "Invalid defaultBillingAddress ID",
          ErrorCode.ADDRESS_DOES_NOT_BELONG_TO_USER,
        );
      }
      userUpdateData.defaultBillingAddressId = defaultBillingAddress;
    }

    if (Object.keys(userUpdateData).length === 0) {
      throw new BadRequestException(
        "No valid fields to update",
        ErrorCode.INVALID_INPUT,
      );
    }

    const updatedUser = await prismaClient.user.update({
      where: { id: userId },
      data: userUpdateData,
      select: {
        id: true,
        username: true,
        email: true,
        defaultShippingAddressId: true,
        defaultBillingAddressId: true,
      },
    });

    return res.json({
      success: true,
      message: "User defaults updated successfully",
      user: updatedUser,
    });
  } catch (error: any) {
    console.error(error);
    return res.status(400).json({
      success: false,
      message: error.message || "Something went wrong",
      code: error.code || "UNKNOWN_ERROR",
    });
  }
};

export const deleteAddressController = async (req: Request, res: Response) => {
  try {
    if (!req.user?.id) {
      throw new NotFoundException(
        "User not authenticated",
        ErrorCode.UNAUTHORIZED,
      );
    }

    // Check if userId is in URL params (admin route) or use authenticated user's ID (regular user route)
    const targetUserId = req.params.userId
      ? Number(req.params.userId)
      : req.user.id;
    const addressId = Number(req.params.id);

    // Check if user can delete this address
    // Admin/Owner can delete any user's address, regular users can only delete their own
    if (
      req.user.role !== UserRole.ADMIN &&
      req.user.role !== UserRole.OWNER &&
      req.user.id !== targetUserId
    ) {
      throw new NotFoundException("Access denied", ErrorCode.UNAUTHORIZED);
    }

    const address = await prismaClient.address.findFirst({
      where: {
        id: addressId,
        userId: targetUserId,
      },
    });

    if (!address) {
      throw new NotFoundException(
        "Address not found",
        ErrorCode.ADDRESS_NOT_FOUND,
      );
    }

    await prismaClient.address.delete({
      where: {
        id: addressId,
      },
    });

    return res.json({ success: true, message: "Address deleted successfully" });
  } catch (error) {
    throw error;
  }
};

// Get all users (Admin only)
export const listUsers = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const userRole = req.user?.role;

    // Only admins and owners can view all users
    if (userRole !== UserRole.ADMIN && userRole !== UserRole.OWNER) {
      throw new UnauthorizedException(
        "Admin access required",
        ErrorCode.UNAUTHORIZED,
      );
    }

    const pages = +(req.query.page || "1");
    const limit = +(req.query.limit || "10");
    const skip = (pages - 1) * limit;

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
        // Exclude password and refreshToken
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json({ message: "Get all users", pages, limit, count, users });
  } catch (error) {
    console.error("Error getting users:", error);
    throw error;
  }
};

// Get user by ID (Admin only)
export const getUserById = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const { id } = req.params;
    const userRole = req.user?.role;

    // Only admins and owners can view user details
    if (userRole !== UserRole.ADMIN && userRole !== UserRole.OWNER) {
      throw new UnauthorizedException(
        "Admin access required",
        ErrorCode.UNAUTHORIZED,
      );
    }

    // Check if id is an array or a string
    const idString = Array.isArray(id) ? id[0] || "" : id || "";
    const userId = parseInt(idString);
    if (isNaN(userId)) {
      throw new NotFoundException("Invalid user ID", ErrorCode.USER_NOT_FOUND);
    }

    const user = await prismaClient.user.findUnique({
      where: { id: userId },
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
        // Exclude password and refreshToken
      },
    });

    if (!user) {
      throw new NotFoundException("User not found", ErrorCode.USER_NOT_FOUND);
    }

    return res.json({ message: "Get user by ID", user });
  } catch (error) {
    console.error("Error getting user by ID:", error);
    throw error;
  }
};

// Update user (Admin only) - can update role, active status
export const updateUserChangeRole = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const { id } = req.params;
    const userRole = req.user?.role;

    // Only admins and owners can update users
    if (userRole !== UserRole.ADMIN && userRole !== UserRole.OWNER) {
      throw new UnauthorizedException(
        "Admin access required",
        ErrorCode.UNAUTHORIZED,
      );
    }

    const idString = Array.isArray(id) ? id[0] || "" : id || "";
    const userId = parseInt(idString);
    if (isNaN(userId)) {
      throw new NotFoundException("Invalid user ID", ErrorCode.USER_NOT_FOUND);
    }

    // Validate role if provided
    if (req.body.role) {
      const validRoles: UserRole[] = [
        UserRole.OWNER,
        UserRole.ADMIN,
        UserRole.USER,
      ];
      if (!validRoles.includes(req.body.role as UserRole)) {
        throw new UnauthorizedException(
          "Invalid role. Must be OWNER, ADMIN, or USER",
          ErrorCode.INVALID_INPUT,
        );
      }
    }

    // Check if user exists
    const existingUser = await prismaClient.user.findUnique({
      where: { id: userId },
    });

    if (!existingUser) {
      throw new NotFoundException("User not found", ErrorCode.USER_NOT_FOUND);
    }

    const updatedUser = await prismaClient.user.update({
      where: { id: userId },
      data: {
        role: (req.body.role as UserRole) || existingUser.role,
      },
      select: {
        //paste to body response
        username: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return res.json({
      message: "User updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Error updating user:", error);
    throw error;
  }
};

// Deactivate user (Admin only)
export const deactivateUser = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const { id } = req.params;
    const userRole = req.user?.role;

    // Only admins and owners can deactivate users
    if (userRole !== UserRole.ADMIN && userRole !== UserRole.OWNER) {
      throw new UnauthorizedException(
        "Admin access required",
        ErrorCode.UNAUTHORIZED,
      );
    }

    const idString = Array.isArray(id) ? id[0] || "" : id || "";
    const userId = parseInt(idString);
    if (isNaN(userId)) {
      throw new NotFoundException("Invalid user ID", ErrorCode.USER_NOT_FOUND);
    }

    // Check if user exists
    const existingUser = await prismaClient.user.findUnique({
      where: { id: userId },
    });

    if (!existingUser) {
      throw new NotFoundException("User not found", ErrorCode.USER_NOT_FOUND);
    }

    // Prevent deactivating yourself
    if (userId === req.user?.id) {
      throw new UnauthorizedException(
        "Cannot deactivate your own account",
        ErrorCode.UNAUTHORIZED,
      );
    }

    const deactivatedUser = await prismaClient.user.update({
      where: { id: userId },
      data: { isActive: false },
      select: {
        id: true,
        username: true,
        email: true,
        role: true,
        isActive: true,
        updatedAt: true,
      },
    });

    return res.json({
      message: "User deactivated successfully",
      user: deactivatedUser,
    });
  } catch (error) {
    console.error("Error deactivating user:", error);
    throw error;
  }
};

// Reset user password (Admin only)
export const resetUserPassword = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;
    const userRole = req.user?.role;

    // Only admins and owners can reset passwords
    if (userRole !== UserRole.ADMIN && userRole !== UserRole.OWNER) {
      throw new UnauthorizedException(
        "Admin access required",
        ErrorCode.UNAUTHORIZED,
      );
    }

    if (!newPassword || newPassword.length < 6) {
      throw new NotFoundException(
        "Password must be at least 6 characters",
        ErrorCode.INVALID_INPUT,
      );
    }

    const idString = Array.isArray(id) ? id[0] || "" : id || "";
    const userId = parseInt(idString);
    if (isNaN(userId)) {
      throw new NotFoundException("Invalid user ID", ErrorCode.USER_NOT_FOUND);
    }

    // Check if user exists
    const existingUser = await prismaClient.user.findUnique({
      where: { id: userId },
    });

    if (!existingUser) {
      throw new NotFoundException("User not found", ErrorCode.USER_NOT_FOUND);
    }

    // Hash new password
    const hashedPassword = hashSync(newPassword, 10);

    const updatedUser = await prismaClient.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
      select: {
        id: true,
        username: true,
        email: true,
        updatedAt: true,
      },
    });

    return res.json({
      message: "Password reset successfully",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Error resetting password:", error);
    throw error;
  }
};
