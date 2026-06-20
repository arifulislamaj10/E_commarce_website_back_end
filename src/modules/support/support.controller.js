import { asyncHandler } from '../../utils/asyncHandler.js';
import { ok, created } from '../../utils/response.js';
import { supportService } from './support.service.js';

export const supportController = {
  create: asyncHandler(async (req, res) => {
    const ticket = await supportService.create({ user: req.user || null, body: req.body });
    created(res, ticket, 'Support ticket created');
  }),

  track: asyncHandler(async (req, res) => {
    ok(res, await supportService.trackByNumber(req.params.ticketNumber));
  }),

  reply: asyncHandler(async (req, res) => {
    ok(res, await supportService.customerReply(req.params.ticketNumber, req.body, req.user || null), 'Reply sent');
  }),

  listMine: asyncHandler(async (req, res) => {
    ok(res, await supportService.listMine(req.user.id));
  }),

  // staff
  adminList: asyncHandler(async (req, res) => {
    ok(res, await supportService.adminList({ page: Number(req.query.page) || 1, status: req.query.status }));
  }),
  adminGet: asyncHandler(async (req, res) => {
    ok(res, await supportService.adminGet(req.params.id));
  }),
  staffReply: asyncHandler(async (req, res) => {
    ok(res, await supportService.staffReply(req.params.id, req.body, req.user), 'Reply sent');
  }),
  setStatus: asyncHandler(async (req, res) => {
    ok(res, await supportService.setStatus(req.params.id, req.body.status), 'Status updated');
  }),
};
