import { asyncHandler } from '../../utils/asyncHandler.js';
import { ok, created } from '../../utils/response.js';
import { reviewService } from './review.service.js';

export const reviewController = {
  submit: asyncHandler(async (req, res) => {
    const review = await reviewService.submit({
      productId: req.params.productId,
      user: req.user || null,
      body: req.body,
    });
    created(res, review, 'Thanks for your review!');
  }),

  highlights: asyncHandler(async (_req, res) => {
    ok(res, await reviewService.highlights(8));
  }),

  listForProduct: asyncHandler(async (req, res) => {
    ok(
      res,
      await reviewService.listForProduct(req.params.productId, {
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 10,
      })
    );
  }),

  adminList: asyncHandler(async (req, res) => {
    ok(
      res,
      await reviewService.adminList({
        page: Number(req.query.page) || 1,
        limit: Number(req.query.limit) || 20,
        approved: req.query.approved,
      })
    );
  }),

  setApproval: asyncHandler(async (req, res) => {
    ok(res, await reviewService.setApproval(req.params.id, req.body.isApproved), 'Review updated');
  }),

  remove: asyncHandler(async (req, res) => {
    ok(res, await reviewService.remove(req.params.id), 'Review deleted');
  }),
};
