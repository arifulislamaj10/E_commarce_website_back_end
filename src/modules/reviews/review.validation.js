import { z } from 'zod';

export const submitReviewSchema = z.object({
  name: z.string().min(2).max(80).optional(), // required for guests, ignored for authed users
  rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional(),
  comment: z.string().max(2000).optional(),
});

export const approvalSchema = z.object({
  isApproved: z.boolean(),
});
