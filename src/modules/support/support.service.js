import mongoose from 'mongoose';
import ApiError from '../../utils/ApiError.js';
import { SupportTicket } from './support.model.js';
import { User } from '../users/user.model.js';

function genTicketNumber() {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.floor(100 + Math.random() * 900);
  return `VX-T-${stamp}-${rand}`;
}

async function resolveName(user, fallback) {
  if (user?.id) {
    const account = await User.findById(user.id).select('name').lean();
    if (account?.name) return account.name;
  }
  return fallback;
}

export const supportService = {
  /** Open a new ticket. Works for guests (name+email required) and logged-in users. */
  async create({ user, body }) {
    const name = await resolveName(user, body.name);
    if (!name) throw ApiError.badRequest('Name is required');

    const ticket = await SupportTicket.create({
      ticketNumber: genTicketNumber(),
      user: user?.id || null,
      name,
      email: body.email,
      subject: body.subject,
      category: body.category || 'other',
      orderNumber: body.orderNumber,
      status: 'OPEN',
      lastReplyBy: 'customer',
      messages: [{ sender: 'customer', name, body: body.message }],
    });
    return ticket.toObject();
  },

  async trackByNumber(ticketNumber) {
    const ticket = await SupportTicket.findOne({ ticketNumber }).lean();
    if (!ticket) throw ApiError.notFound('Ticket not found');
    return ticket;
  },

  /** Customer adds a reply to their own thread (ticketNumber acts as the access key). */
  async customerReply(ticketNumber, { name, body }, user) {
    const ticket = await SupportTicket.findOne({ ticketNumber });
    if (!ticket) throw ApiError.notFound('Ticket not found');
    if (ticket.status === 'CLOSED') throw ApiError.badRequest('This ticket is closed. Please open a new one.');

    const displayName = (await resolveName(user, name)) || ticket.name;
    ticket.messages.push({ sender: 'customer', name: displayName, body });
    ticket.status = 'OPEN';
    ticket.lastReplyBy = 'customer';
    await ticket.save();
    return ticket.toObject();
  },

  listMine(userId) {
    return SupportTicket.find({ user: userId }).sort({ updatedAt: -1 }).lean();
  },

  // ── Staff / admin ──
  async adminList({ page = 1, limit = 20, status }) {
    const filter = status ? { status } : {};
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      SupportTicket.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
      SupportTicket.countDocuments(filter),
    ]);
    return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } };
  },

  async adminGet(id) {
    if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest('Invalid ticket id');
    const ticket = await SupportTicket.findById(id).lean();
    if (!ticket) throw ApiError.notFound('Ticket not found');
    return ticket;
  },

  async staffReply(id, { body }, staff) {
    const ticket = await SupportTicket.findById(id);
    if (!ticket) throw ApiError.notFound('Ticket not found');
    const name = (await resolveName(staff, 'Support')) || 'Support';
    ticket.messages.push({ sender: 'staff', name, body });
    ticket.status = 'PENDING'; // awaiting customer
    ticket.lastReplyBy = 'staff';
    await ticket.save();
    return ticket.toObject();
  },

  async setStatus(id, status) {
    const ticket = await SupportTicket.findByIdAndUpdate(id, { status }, { new: true });
    if (!ticket) throw ApiError.notFound('Ticket not found');
    return ticket.toObject();
  },
};
