import mongoose from 'mongoose';
import ApiError from '../../utils/ApiError.js';
import { Order } from './order.model.js';
import { Product } from '../products/product.model.js';
import { Cart } from '../cart/cart.model.js';
import { User } from '../users/user.model.js';
import { loyaltyService } from '../loyalty/loyalty.service.js';

// Flat-rate shipping inside Bangladesh; free over a threshold (BDT).
const SHIPPING_FEE = 60;
const FREE_SHIPPING_OVER = 3000;

function genOrderNumber() {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `VX-${stamp}-${rand}`;
}

/**
 * Resolve raw cart items [{ productId, quantity }] into priced, stock-checked
 * order lines using live DB prices (never trust client prices, spec §7.2).
 */
async function priceItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw ApiError.badRequest('Order must contain at least one item');
  }
  const ids = rawItems.map((i) => i.productId);
  const products = await Product.find({ _id: { $in: ids }, isActive: true }).lean();
  const byId = new Map(products.map((p) => [p._id.toString(), p]));

  const lines = [];
  let subtotal = 0;
  for (const raw of rawItems) {
    const p = byId.get(String(raw.productId));
    if (!p) throw ApiError.badRequest(`Product unavailable: ${raw.productId}`);
    const qty = Number(raw.quantity) || 1;
    if (qty > p.stock) throw ApiError.badRequest(`Insufficient stock for "${p.title}" (have ${p.stock})`);
    const lineTotal = p.price * qty;
    subtotal += lineTotal;
    lines.push({
      product: p._id,
      title: p.title,
      slug: p.slug,
      thumbnail: p.thumbnail || p.images?.[0],
      price: p.price,
      quantity: qty,
      lineTotal,
    });
  }
  return { lines, subtotal };
}

export const orderService = {
  /**
   * Create an order (Step 1 of payment flow, spec §6.2 → status PENDING).
   * Works for both authenticated users and guests.
   */
  async create({ userId = null, items, shipping, paymentMethod, redeemPoints = 0 }) {
    const { lines, subtotal } = await priceItems(items);
    const shippingFee = subtotal >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FEE;

    // Loyalty redemption — logged-in users only (spec §11).
    let redemption = { points: 0, discount: 0 };
    if (userId && redeemPoints > 0) {
      const user = await User.findById(userId).select('loyaltyPoints').lean();
      if (!user) throw ApiError.unauthorized();
      redemption = loyaltyService.computeRedemption(user.loyaltyPoints, redeemPoints, subtotal);
    }

    const total = Math.max(0, subtotal + shippingFee - redemption.discount);

    // Atomically reserve stock for each line; roll back on any shortfall.
    const decremented = [];
    try {
      for (const line of lines) {
        const updated = await Product.findOneAndUpdate(
          { _id: line.product, stock: { $gte: line.quantity } },
          { $inc: { stock: -line.quantity } }
        );
        if (!updated) throw ApiError.conflict(`"${line.title}" just went out of stock`);
        decremented.push(line);
      }
    } catch (err) {
      for (const line of decremented) {
        await Product.updateOne({ _id: line.product }, { $inc: { stock: line.quantity } });
      }
      throw err;
    }

    // COD orders are confirmed immediately; gateway methods stay PENDING until webhook.
    const isCOD = paymentMethod === 'COD';
    const order = await Order.create({
      orderNumber: genOrderNumber(),
      user: userId,
      isGuest: !userId,
      items: lines,
      shipping,
      subtotal,
      shippingFee,
      discount: redemption.discount,
      pointsRedeemed: redemption.points,
      total,
      paymentMethod,
      paymentStatus: isCOD ? 'PENDING' : 'PENDING',
      status: isCOD ? 'CONFIRMED' : 'PENDING',
      statusHistory: [{ status: isCOD ? 'CONFIRMED' : 'PENDING', note: 'Order created' }],
    });

    // Deduct redeemed points + record the ledger entry now the order exists.
    if (userId && redemption.points > 0) {
      await loyaltyService.applyRedemption(userId, redemption.points, order._id);
    }

    // Clear the server cart for logged-in users.
    if (userId) await Cart.findOneAndUpdate({ user: userId }, { items: [] });

    return order.toObject();
  },

  async getById(id, requester) {
    if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest('Invalid order id');
    const order = await Order.findById(id).lean();
    if (!order) throw ApiError.notFound('Order not found');
    // Owners + staff only (guests fetch via order number lookup endpoint).
    const isStaff = requester && ['admin', 'super_admin', 'manager', 'support'].includes(requester.role);
    const isOwner = requester && order.user && order.user.toString() === requester.id;
    if (!isStaff && !isOwner) throw ApiError.forbidden();
    return order;
  },

  async trackByNumber(orderNumber) {
    const order = await Order.findOne({ orderNumber }).lean();
    if (!order) throw ApiError.notFound('Order not found');
    // Public-safe tracking projection
    return {
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      total: order.total,
      createdAt: order.createdAt,
      statusHistory: order.statusHistory,
    };
  },

  listMine(userId, { page = 1, limit = 10 }) {
    const skip = (page - 1) * limit;
    return Order.find({ user: userId }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean();
  },

  // Admin: list + update status
  async listAll({ page = 1, limit = 20, status }) {
    const filter = status ? { status } : {};
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Order.countDocuments(filter),
    ]);
    return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } };
  },

  async updateStatus(id, status, note) {
    const order = await Order.findById(id);
    if (!order) throw ApiError.notFound('Order not found');
    order.status = status;
    if (status === 'DELIVERED' && order.paymentMethod === 'COD') order.paymentStatus = 'PAID';
    order.statusHistory.push({ status, note });

    // Award loyalty points once an order is delivered (idempotent).
    if (status === 'DELIVERED' && order.user) {
      const earned = await loyaltyService.award(order.user, order);
      if (earned) order.pointsEarned = earned;
    }

    await order.save();
    return order.toObject();
  },
};
