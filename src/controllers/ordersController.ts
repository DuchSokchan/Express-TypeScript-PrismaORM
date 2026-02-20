import { Request, Response } from "express";
import prismaClient from "../index";
import { NotFoundException, BadRequestException } from "../exceptions";
import { ErrorCode } from "../exceptions/HttpException";
import { OrderEventStatus } from "@prisma/client";

export const createOrder = async (req: Request, res: Response) => {
  try {
    // 1. Verify User Identity
    if (!req.user?.id) {
      throw new NotFoundException(
        "User not authenticated",
        ErrorCode.UNAUTHORIZED,
      );
    }

    // 2. Extract order data from request body
    // Handle both array and object formats
    let orderData;
    if (Array.isArray(req.body) && req.body.length > 0) {
      orderData = req.body[0];
    } else if (typeof req.body === "object" && req.body !== null) {
      orderData = req.body;
    } else {
      throw new BadRequestException(
        "Invalid request body format. Expected object or array with one object.",
        ErrorCode.INVALID_INPUT,
      );
    }

    const { address, productId, quantity, price, status } = orderData;

    // 3. Debug: Log request body to see what's being received
    console.log("Order data:", orderData);

    // 4. Validate required fields
    if (!address || !productId || !quantity || !price) {
      throw new BadRequestException(
        `Missing required fields. Received: ${JSON.stringify(orderData)}`,
        ErrorCode.INVALID_INPUT,
      );
    }

    // 4. Start a Prisma Transaction
    return await prismaClient.$transaction(async (tx) => {
      // 5. Verify product exists and get current price
      const product = await tx.product.findUnique({
        where: { id: Number(productId) },
      });

      if (!product) {
        throw new NotFoundException(
          "Product not found",
          ErrorCode.PRODUCT_NOT_FOUND,
        );
      }

      // 6. Calculate Total Price
      const netAmount = Number(price) * Number(quantity);

      // 7. Format address for storage
      const formattedAddress = `${address.lineOne}, ${address.lineTwo || ""}, ${address.city}, ${address.country}-${address.pinCode || ""}`;

      // 8. Create order
      const order = await tx.order.create({
        data: {
          userId: Number(req.user?.id),
          netAmount,
          address: formattedAddress,
          products: {
            create: {
              productId: Number(productId),
              quantity: Number(quantity),
              price: Number(price),
            },
          },
        },
      });

      // 9. Create order event
      const orderEvent = await tx.orderEvent.create({
        data: {
          orderId: order.id,
          status: (status as OrderEventStatus) || OrderEventStatus.PENDING,
        },
      });

      return res.json({
        message: "Order created successfully",
        order,
        orderEvent,
      });
    });
  } catch (error) {
    throw error;
  }
};

// List Order
export const listOrders = async (req: Request, res: Response) => {
  try {
    if (!req.user?.id) {
      throw new NotFoundException(
        "User not authenticated",
        ErrorCode.UNAUTHORIZED,
      );
    }

    const orders = await prismaClient.order.findMany({
      where: {
        userId: Number(req.user?.id),
      },
      include: {
        products: {
          include: {
            product: true,
          },
        },
        events: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.json(orders);
  } catch (error) {
    console.error("List orders error:", error);
    return res.status(500).json({
      message: "Internal Server Error",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
// List All Order
export const listAllOrders = async (req: Request, res: Response) => {
  let whereClause = {};
  const status = req.query.status;
  try {
    if (status) {
      whereClause = {
        events: {
          some: {
            status,
          },
        },
      };
    }
    const orders = await prismaClient.order.findMany({
      where: whereClause,
      skip: Number(req.query.skip) || 0,
      take: Number(req.query.take) || 5,
      orderBy: {
        createdAt: "desc",
      },
    });
    return res.json(orders);
  } catch (error) {
    throw new NotFoundException(
      "List all orders error",
      ErrorCode.ORDER_NOT_FOUND,
    );
  }
};
// ListuserOrder
export const ListUserOrder = async (req: Request, res: Response) => {
  const status = req.query.status as string;

  const whereClause: any = {
    userId: Number(req.user?.id),
    ...(status && {
      events: {
        some: {
          status: status as OrderEventStatus,
        },
      },
    }),
  };

  try {
    const orders = await prismaClient.order.findMany({
      where: whereClause,
      skip: Number(req.query.skip) || 0,
      take: Number(req.query.take) || 5,
    });
    return res.json(orders);
  } catch (error) {
    throw new NotFoundException(
      "List user orders error",
      ErrorCode.ORDER_NOT_FOUND,
    );
  }
};
// Get Order
export const getOrderById = async (req: Request, res: Response) => {
  try {
    const order = await prismaClient.order.findFirstOrThrow({
      where: {
        id: Number(req.params.id),
      },
      include: {
        products: true,
        events: true,
      },
    });

    return res.json({
      message: "Get order by id",
      order,
    });
  } catch (error) {
    throw new NotFoundException(
      "Get order by id error",
      ErrorCode.ORDER_NOT_FOUND,
    );
  }
};

export const changeStatus = async (req: Request, res: Response) => {
  try {
    const orderId = Number(req.params.id);
    const status = (req.query.status as string) || req.body.status;

    if (!status) {
      throw new BadRequestException(
        "Status is required (either as query parameter or in request body)",
        ErrorCode.INVALID_INPUT,
      );
    }

    // wrap in transaction
    const order = await prismaClient.$transaction(async (tx) => {
      const order = await tx.order.update({
        where: {
          id: orderId,
        },
        data: {
          events: {
            create: {
              status: status,
            },
          }
        },
      });

      return order;
    });

    return res.json({
      message: "Order status updated successfully",
      order,
      currentStatus: status,
    });
  } catch (error) {
    throw new NotFoundException(
      "Change status error",
      ErrorCode.ORDER_NOT_FOUND,
    );
  }
};

// Cancel Order
export const cancelOrder = async (req: Request, res: Response) => {
  try {
    // First check if order exists and belongs to user
    const existingOrder = await prismaClient.order.findFirst({
      where: {
        id: Number(req.params.id),
        userId: Number(req.user?.id),
      },
      include: {
        events: true,
      },
    });

    if (!existingOrder) {
      return res.status(404).json({
        message:
          "Order not found or you don't have permission to cancel this order",
      });
    }

    // Check if order is already cancelled
    const isAlreadyCancelled = existingOrder.events.some(
      (event: any) => event.status === OrderEventStatus.CANCELLED,
    );

    if (isAlreadyCancelled) {
      throw new BadRequestException(
        "Order is already cancelled",
        ErrorCode.UNPROCESSABLE_ENTITY,
      );
    }

    // Update order status to CANCELLED by creating an order event
    const updatedOrder = await prismaClient.$transaction(async (tx) => {
      await tx.orderEvent.create({
        data: {
          orderId: existingOrder.id,
          status: OrderEventStatus.CANCELLED,
        },
      });

      return tx.order.findFirst({
        where: { id: existingOrder.id },
        include: {
          products: true,
          events: true,
        },
      });
    });

    return res.json({
      message: "Order cancelled successfully",
      order: updatedOrder,
    });
  } catch (error) {
    console.error("Cancel order error:", error);
    return res.status(500).json({
      message: "Failed to cancel order. Please try again later.",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
