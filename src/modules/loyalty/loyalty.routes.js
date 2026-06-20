import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.js';
import { loyaltyController } from './loyalty.controller.js';

const router = Router();

// Logged-in customer's points balance, tier and history (spec §11)
router.get('/me', requireAuth, loyaltyController.me);

export default router;
