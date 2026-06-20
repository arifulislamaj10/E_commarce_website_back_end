import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { cartController } from './cart.controller.js';

const router = Router();

const addSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive().default(1),
  variantId: z.string().nullable().optional(),
});
const updateSchema = z.object({ quantity: z.number().int() });

// Server-side cart is for authenticated users. Guests use a client-side cart
// and pass items straight into order creation (guest checkout, spec §11).
router.use(requireAuth);
router.get('/', cartController.get);
router.post('/items', validate(addSchema), cartController.addItem);
router.patch('/items/:productId', validate(updateSchema), cartController.updateItem);
router.delete('/items/:productId', cartController.removeItem);
router.delete('/', cartController.clear);

export default router;
