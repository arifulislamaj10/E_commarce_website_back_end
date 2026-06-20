import { asyncHandler } from '../../utils/asyncHandler.js';
import { ok } from '../../utils/response.js';
import { analyticsService } from './analytics.service.js';

export const analyticsController = {
  dashboard: asyncHandler(async (_req, res) => {
    ok(res, await analyticsService.dashboard());
  }),
};
