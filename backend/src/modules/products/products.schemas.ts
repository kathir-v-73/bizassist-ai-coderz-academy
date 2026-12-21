import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required').max(180),
  category: z.string().trim().min(2, 'Category is required').max(100),
  description: z.string().trim().max(2000).nullable().optional(),
  purchasePrice: z.coerce.number().min(0).max(9999999).nullable().optional(),
  sellingPrice: z.coerce.number().min(0, 'Selling price must be 0 or more').max(9999999),
  mrp: z.coerce.number().min(0).max(9999999).nullable().optional(),
  stockQuantity: z.coerce.number().int().min(0).max(1000000).default(0),
  isAvailable: z.boolean().default(true),
  imageUrl: z.string().trim().max(500).nullable().optional(),
});

export const updateProductSchema = createProductSchema.partial().refine(
  (obj) => Object.keys(obj).length > 0,
  'At least one field is required to update',
);

export const listProductsQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  availability: z.enum(['all', 'available', 'unavailable', 'low_stock', 'out_of_stock']).default('all'),
  sortBy: z.enum(['name', 'sellingPrice', 'stockQuantity', 'createdAt']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
