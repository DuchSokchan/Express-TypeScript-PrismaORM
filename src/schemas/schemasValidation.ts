import { z } from "zod";

// Product Schemas
const ProductSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(5, "Description too short"),
  price: z.number().positive("Price must be a positive number"),
  tag: z.string().optional(),
  stock: z.number().int().min(0, "Stock must be non-negative").optional(),
  categoryId: z
    .number()
    .int()
    .positive("Category ID must be positive")
    .optional(),
});

// Category Schemas
const CategorySchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(500).optional(),
  image: z.string().url("Image must be a valid URL").optional(),
  parentId: z.number().int().positive().nullable().optional(),
});

// Address Schemas
const AddressSchema = z.object({
  lineOne: z.string().min(1, "Address line 1 is required"),
  lineTwo: z.string().optional().nullable(),
  city: z.string().min(1, "City is required"),
  country: z.string().min(1, "Country is required"),
  pinCode: z.string().optional().nullable(),
});
// Update address schema
const UpdateAddressSchema = z.object({
  lineOne: z.string().min(1, "Address line 1 is required").optional(),
  lineTwo: z.string().optional().nullable(),
  city: z.string().min(1, "City is required").optional(),
  country: z.string().min(1, "Country is required").optional(),
  pinCode: z.string().optional().nullable(),
  defaultShippingAddress: z.number().optional(),
  defaultBillingAddress: z.number().optional(),
});

// Array schemas for bulk operations
const ProductsArraySchema = z.array(ProductSchema);
const CategoriesArraySchema = z.array(CategorySchema);
// Export all schemas
export {
  ProductSchema,
  CategorySchema,
  AddressSchema,
  UpdateAddressSchema,
  ProductsArraySchema,
  CategoriesArraySchema,
};

export default ProductSchema;
