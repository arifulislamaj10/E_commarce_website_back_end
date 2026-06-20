import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middlewares/validate.js';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { categoryController } from './category.controller.js';

const router = Router();

const categorySchema = z.object({
  name: z.string().min(2),
  slug: z.string().optional(),
  description: z.string().optional(),
  image: z.string().optional(),
  parent: z.string().nullable().optional(),
  sortOrder: z.number().optional(),
  isActive: z.boolean().optional(),
});

// Admin-only management (spec §7.1 RBAC)
const admins = requireRole('admin', 'super_admin', 'manager');

router.get('/', categoryController.list);
// Must precede ":slug" so "/admin/all" isn't read as a slug.
router.get('/admin/all', requireAuth, admins, categoryController.adminList);
router.get('/:slug', categoryController.getBySlug);

router.post('/', requireAuth, admins, validate(categorySchema), categoryController.create);
router.patch('/:id', requireAuth, admins, validate(categorySchema.partial()), categoryController.update);
router.delete('/:id', requireAuth, admins, categoryController.remove);

export default router;
