import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { productController } from './product.controller.js';
import { productSchema } from './product.validation.js';

const router = Router();

const admins = requireRole('admin', 'super_admin', 'manager');

router.get('/', productController.list);
// Admin list must precede the ":slug" route so "/admin/all" isn't read as a slug.
router.get('/admin/all', requireAuth, admins, productController.adminList);
router.get('/:slug', productController.getBySlug);

router.post('/', requireAuth, admins, validate(productSchema), productController.create);
router.patch('/:id', requireAuth, admins, validate(productSchema.partial()), productController.update);
router.delete('/:id', requireAuth, admins, productController.remove);

export default router;
