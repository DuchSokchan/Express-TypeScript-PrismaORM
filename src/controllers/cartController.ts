// controller for cart
import { Request, Response } from "express";
import { CreateCartSchema, ChangeQuantitySchema } from "../schemas/cart";
import { NotFoundException } from "../exceptions";
import { ErrorCode } from "../exceptions/HttpException";
import { Product } from "@prisma/client";
import prismaClient from "../index";

export const addItemToCart = async (req: Request, res: Response) => {
  // check for existing of same product in user's cart item
  const validatedData = CreateCartSchema.parse(req.body);
  let product: Product;
  try {
    if (!req.user?.id) {
      throw new NotFoundException(
        "User not authenticated",
        ErrorCode.UNAUTHORIZED,
      );
    }

    product = await prismaClient.product.findFirstOrThrow({
      where: {
        id: validatedData.productId,
      },
    });

    const cart = await prismaClient.cartItem.create({
      data: {
        userId: req.user.id,
        productId: product.id,
        quantity: validatedData.quantity,
      },
    });

    res.json(cart);
  } catch (error) {
    throw new NotFoundException(
      "Failed to add item to cart",
      ErrorCode.CART_NOT_FOUND,
    );
  }
};

export const changeQuantity = async (req: Request, res: Response) => {
  // check user change quantity of cart item
  const validatedData = ChangeQuantitySchema.parse(req.body);

  try {
    const updateCart = await prismaClient.cartItem.update({
      where: {
        id: Number(req.params.id),
      },
      data: {
        quantity: validatedData.quantity,
      },
    });

    res.json(updateCart);
  } catch (error) {
    throw new NotFoundException(
      "Cart item not found",
      ErrorCode.CART_NOT_FOUND,
    );
  }
};

export const deleteCartController = async (req: Request, res: Response) => {
  // check user delete cart item
  if (!req.user?.id) {
    throw new NotFoundException(
      "User not authenticated",
      ErrorCode.UNAUTHORIZED,
    );
  }

  try {
    await prismaClient.cartItem.delete({
      where: {
        id: Number(req.params.id),
      },
    });
    res.json({ success: true, message: "Cart item deleted successfully" });
  } catch (error) {
    throw new NotFoundException(
      "Cart item not found",
      ErrorCode.CART_NOT_FOUND,
    );
  }
};

export const getCartController = async (req: Request, res: Response) => {
  const userId = req.user?.id;
  if (!userId) {
    throw new NotFoundException(
      "User not authenticated",
      ErrorCode.UNAUTHORIZED,
    );
  }

  const cart = await prismaClient.cartItem.findMany({
    where: {
      userId: userId,
    },
    include: {
      product: true,
    },
  });

  res.json(cart);
};
