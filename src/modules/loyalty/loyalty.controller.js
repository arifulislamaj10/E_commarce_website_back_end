import { asyncHandler } from '../../utils/asyncHandler.js';
import { ok } from '../../utils/response.js';
import { loyaltyService } from './loyalty.service.js';

export const loyaltyController = {
  me: asyncHandler(async (req, res) => {
    ok(res, await loyaltyService.summary(req.user.id));
  }),
};
