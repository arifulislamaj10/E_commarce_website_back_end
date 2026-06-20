import { z } from 'zod';

export const createTicketSchema = z.object({
  name: z.string().min(2).max(80).optional(), // required for guests
  email: z.string().email(),
  subject: z.string().min(3).max(160),
  category: z.enum(['order', 'payment', 'delivery', 'product', 'return', 'other']).optional(),
  orderNumber: z.string().max(40).optional(),
  message: z.string().min(5).max(4000),
});

export const replySchema = z.object({
  name: z.string().min(2).max(80).optional(),
  body: z.string().min(1).max(4000),
});

export const statusSchema = z.object({
  status: z.enum(['OPEN', 'PENDING', 'RESOLVED', 'CLOSED']),
});
