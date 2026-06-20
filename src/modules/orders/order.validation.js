import { z } from 'zod';

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().positive(),
      })
    )
    .min(1),
  shipping: z.object({
    name: z.string().min(2),
    phone: z.string().min(6),
    email: z.string().email().optional(),
    line1: z.string().min(3),
    area: z.string().optional(),
    city: z.string().min(2),
    district: z.string().optional(),
    postcode: z.string().optional(),
    notes: z.string().optional(),
  }),
  paymentMethod: z.enum(['COD', 'bKash', 'Nagad', 'SSLCommerz']),
  redeemPoints: z.number().int().nonnegative().optional(), // loyalty redemption (logged-in only)
});

export const updateStatusSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'FAILED']),
  note: z.string().optional(),
});
