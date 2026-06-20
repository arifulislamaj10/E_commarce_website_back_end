import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes.js';
import categoryRoutes from '../modules/categories/category.routes.js';
import productRoutes from '../modules/products/product.routes.js';
import cartRoutes from '../modules/cart/cart.routes.js';
import orderRoutes from '../modules/orders/order.routes.js';
import reviewRoutes from '../modules/reviews/review.routes.js';
import supportRoutes from '../modules/support/support.routes.js';
import loyaltyRoutes from '../modules/loyalty/loyalty.routes.js';
import analyticsRoutes from '../modules/analytics/analytics.routes.js';

const router = Router();

router.get('/', (_req, res) =>
  res.json({
    name: 'VelouraX API',
    version: '1.0.0',
    docs: 'Premium single-vendor e-commerce (Phase 1 — modular monolith)',
    endpoints: ['/auth', '/categories', '/products', '/cart', '/orders', '/reviews', '/support', '/loyalty', '/admin'],
  })
);

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/cart', cartRoutes);
router.use('/orders', orderRoutes);
router.use('/reviews', reviewRoutes);
router.use('/support', supportRoutes);
router.use('/loyalty', loyaltyRoutes);
router.use('/admin', analyticsRoutes);

export default router;
