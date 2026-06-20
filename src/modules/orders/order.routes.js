import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { requireAuth, optionalAuth, requireRole } from '../../middlewares/auth.js';
import { orderController } from './order.controller.js';
import { createOrderSchema, updateStatusSchema } from './order.validation.js';

const router = Router();

// Checkout — works for guests and logged-in users
router.post('/', optionalAuth, validate(createOrderSchema), orderController.create);

// Public order tracking by order number
router.get('/track/:orderNumber', orderController.track);

// Authenticated customer
router.get('/mine', requireAuth, orderController.listMine);

// Admin/staff
const staff = requireRole('admin', 'super_admin', 'manager', 'support');
router.get('/admin/all', requireAuth, staff, orderController.listAll);
router.patch('/:id/status', requireAuth, staff, validate(updateStatusSchema), orderController.updateStatus);

// Single order (owner or staff)
router.get('/:id', requireAuth, orderController.getById);

export default router;
