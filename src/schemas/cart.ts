import z from "zod";

// CartItem Schemas
export const CreateCartSchema = z.object({
  productId: z.number(),
  quantity: z.number(),
});

export const ChangeQuantitySchema = z.object({
  quantity: z.number(),
});

