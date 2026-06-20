import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { requireAuth, optionalAuth, requireRole } from '../../middlewares/auth.js';
import { supportController } from './support.controller.js';
import { createTicketSchema, replySchema, statusSchema } from './support.validation.js';

const router = Router();

const staff = requireRole('admin', 'super_admin', 'manager', 'support');

// ── Staff / admin (must precede the public "/:ticketNumber"-style routes) ──
router.get('/admin/all', requireAuth, staff, supportController.adminList);
router.get('/admin/:id', requireAuth, staff, supportController.adminGet);
router.post('/admin/:id/reply', requireAuth, staff, validate(replySchema), supportController.staffReply);
router.patch('/admin/:id/status', requireAuth, staff, validate(statusSchema), supportController.setStatus);

// ── Authenticated customer ──
router.get('/mine', requireAuth, supportController.listMine);

// ── Public / guest-friendly ──
router.post('/', optionalAuth, validate(createTicketSchema), supportController.create);
router.get('/track/:ticketNumber', supportController.track);
router.post('/track/:ticketNumber/reply', optionalAuth, validate(replySchema), supportController.reply);

export default router;
