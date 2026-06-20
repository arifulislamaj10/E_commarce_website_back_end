import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { requireAuth, optionalAuth, requireRole } from '../../middlewares/auth.js';
import { reviewController } from './review.controller.js';
import { submitReviewSchema, approvalSchema } from './review.validation.js';

const router = Router();

const staff = requireRole('admin', 'super_admin', 'manager', 'support');

// Admin moderation — declared before "/:id" style params to avoid collisions.
router.get('/admin/all', requireAuth, staff, reviewController.adminList);
router.patch('/:id/approval', requireAuth, staff, validate(approvalSchema), reviewController.setApproval);
router.delete('/:id', requireAuth, staff, reviewController.remove);

// Public: testimonials for the home page (recent high-rating reviews)
router.get('/highlights', reviewController.highlights);

// Public: list approved reviews for a product
router.get('/product/:productId', reviewController.listForProduct);

// Submit a review — guests allowed (name required); authed users get verified badge + one-per-product
router.post('/product/:productId', optionalAuth, validate(submitReviewSchema), reviewController.submit);

export default router;
