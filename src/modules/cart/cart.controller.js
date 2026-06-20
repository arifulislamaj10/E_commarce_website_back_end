import { asyncHandler } from '../../utils/asyncHandler.js';
import { ok } from '../../utils/response.js';
import { cartService } from './cart.service.js';

export const cartController = {
  get: asyncHandler(async (req, res) => {
    ok(res, await cartService.get(req.user.id));
  }),
  addItem: asyncHandler(async (req, res) => {
    ok(res, await cartService.addItem(req.user.id, req.body), 'Item added');
  }),
  updateItem: asyncHandler(async (req, res) => {
    ok(res, await cartService.updateItem(req.user.id, req.params.productId, req.body.quantity), 'Cart updated');
  }),
  removeItem: asyncHandler(async (req, res) => {
    ok(res, await cartService.removeItem(req.user.id, req.params.productId), 'Item removed');
  }),
  clear: asyncHandler(async (req, res) => {
    ok(res, await cartService.clear(req.user.id), 'Cart cleared');
  }),
};
