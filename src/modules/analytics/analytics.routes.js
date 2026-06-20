import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { analyticsController } from './analytics.controller.js';

const router = Router();

// Admin dashboard metrics (spec §4.3 analytics, §3.2 role-based views)
router.get(
  '/stats',
  requireAuth,
  requireRole('admin', 'super_admin', 'manager'),
  analyticsController.dashboard
);

export default router;
