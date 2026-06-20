import { asyncHandler } from '../../utils/asyncHandler.js';
import { ok, created } from '../../utils/response.js';
import { categoryService } from './category.service.js';

export const categoryController = {
  list: asyncHandler(async (_req, res) => {
    ok(res, await categoryService.list());
  }),
  adminList: asyncHandler(async (_req, res) => {
    ok(res, await categoryService.list({ activeOnly: false }));
  }),
  getBySlug: asyncHandler(async (req, res) => {
    ok(res, await categoryService.getBySlug(req.params.slug));
  }),
  create: asyncHandler(async (req, res) => {
    created(res, await categoryService.create(req.body), 'Category created');
  }),
  update: asyncHandler(async (req, res) => {
    ok(res, await categoryService.update(req.params.id, req.body), 'Category updated');
  }),
  remove: asyncHandler(async (req, res) => {
    ok(res, await categoryService.remove(req.params.id), 'Category deleted');
  }),
};
