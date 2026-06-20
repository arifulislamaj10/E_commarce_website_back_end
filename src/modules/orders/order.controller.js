import { asyncHandler } from '../../utils/asyncHandler.js';
import { ok, created } from '../../utils/response.js';
import { orderService } from './order.service.js';

export const orderController = {
  // Guest or authenticated checkout (optionalAuth populates req.user when present)
  create: asyncHandler(async (req, res) => {
    const order = await orderService.create({
      userId: req.user?.id || null,
      items: req.body.items,
      shipping: req.body.shipping,
      paymentMethod: req.body.paymentMethod,
      redeemPoints: req.body.redeemPoints || 0,
    });
    created(res, order, 'Order placed');
  }),

  track: asyncHandler(async (req, res) => {
    ok(res, await orderService.trackByNumber(req.params.orderNumber));
  }),

  getById: asyncHandler(async (req, res) => {
    ok(res, await orderService.getById(req.params.id, req.user));
  }),

  listMine: asyncHandler(async (req, res) => {
    ok(res, await orderService.listMine(req.user.id, { page: Number(req.query.page) || 1 }));
  }),

  listAll: asyncHandler(async (req, res) => {
    ok(res, await orderService.listAll({ page: Number(req.query.page) || 1, status: req.query.status }));
  }),

  updateStatus: asyncHandler(async (req, res) => {
    ok(res, await orderService.updateStatus(req.params.id, req.body.status, req.body.note), 'Status updated');
  }),
};
