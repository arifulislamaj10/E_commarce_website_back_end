import { z } from 'zod';

export const productSchema = z.object({
  title: z.string().min(2).max(160),
  slug: z.string().optional(),
  description: z.string().optional(),
  brand: z.string().optional(),
  category: z.string().min(1),
  price: z.number().nonnegative(),
  compareAtPrice: z.number().nonnegative().optional(),
  images: z.array(z.string()).optional(),
  thumbnail: z.string().optional(),
  stock: z.number().int().nonnegative().optional(),
  variants: z
    .array(
      z.object({
        name: z.string(),
        value: z.string(),
        sku: z.string().optional(),
        stock: z.number().int().nonnegative().optional(),
        priceDelta: z.number().optional(),
      })
    )
    .optional(),
  tags: z.array(z.string()).optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
});
