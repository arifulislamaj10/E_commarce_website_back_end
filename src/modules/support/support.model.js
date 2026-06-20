import mongoose from 'mongoose';

export const TICKET_STATUS = ['OPEN', 'PENDING', 'RESOLVED', 'CLOSED'];
export const TICKET_CATEGORIES = ['order', 'payment', 'delivery', 'product', 'return', 'other'];

const messageSchema = new mongoose.Schema(
  {
    sender: { type: String, enum: ['customer', 'staff'], required: true },
    name: { type: String, required: true }, // display name snapshot
    body: { type: String, required: true, maxlength: 4000 },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ticketSchema = new mongoose.Schema(
  {
    ticketNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, // null = guest
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },

    subject: { type: String, required: true, trim: true },
    category: { type: String, enum: TICKET_CATEGORIES, default: 'other' },
    orderNumber: { type: String, trim: true }, // optional reference

    status: { type: String, enum: TICKET_STATUS, default: 'OPEN' },
    messages: { type: [messageSchema], default: [] },
    lastReplyBy: { type: String, enum: ['customer', 'staff'], default: 'customer' },
  },
  { timestamps: true }
);

ticketSchema.index({ user: 1, createdAt: -1 });
ticketSchema.index({ status: 1, updatedAt: -1 });

export const SupportTicket = mongoose.model('SupportTicket', ticketSchema);
