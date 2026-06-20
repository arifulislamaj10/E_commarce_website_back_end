import { asyncHandler } from '../../utils/asyncHandler.js';
import { ok, created } from '../../utils/response.js';
import { productService } from './product.service.js';

export const productController = {
  list: asyncHandler(async (req, res) => {
    ok(res, await productService.list(req.query));
  }),
  getBySlug: asyncHandler(async (req, res) => {
    ok(res, await productService.getBySlug(req.params.slug));
  }),
  adminList: asyncHandler(async (req, res) => {
    ok(res, await productService.adminList(req.query));
  }),
  create: asyncHandler(async (req, res) => {
    created(res, await productService.create(req.body), 'Product created');
  }),
  update: asyncHandler(async (req, res) => {
    ok(res, await productService.update(req.params.id, req.body), 'Product updated');
  }),
  remove: asyncHandler(async (req, res) => {
    ok(res, await productService.remove(req.params.id), 'Product deleted');
  }),
};
