import ApiError from '../../utils/ApiError.js';
import { User } from '../users/user.model.js';
import { PointsTransaction } from './loyalty.model.js';

// ─── Loyalty economics (spec §11) ───
export const POINTS_PER_BDT = 1 / 100; // earn 1 point per ৳100 spent
export const BDT_PER_POINT = 0.5; // redeem: 1 point = ৳0.5  (100 pts = ৳50)
export const MIN_REDEEM = 100; // can't redeem fewer than this

const TIERS = [
  { name: 'Platinum', min: 2000, perk: 'Free shipping + early access to drops' },
  { name: 'Gold', min: 500, perk: 'Free shipping on every order' },
  { name: 'Silver', min: 0, perk: 'Earn 1 point per ৳100' },
];

export function tierFor(lifetimePoints) {
  const t = TIERS.find((tier) => lifetimePoints >= tier.min) || TIERS[TIERS.length - 1];
  const next = [...TIERS].reverse().find((tier) => tier.min > lifetimePoints);
  return {
    name: t.name,
    perk: t.perk,
    next: next ? { name: next.name, pointsAway: next.min - lifetimePoints } : null,
  };
}

export const loyaltyService = {
  pointsForOrder: (total) => Math.floor(total * POINTS_PER_BDT),

  /**
   * Pure calculation — how many points can actually be redeemed and the BDT
   * discount, given a balance and the order subtotal. No mutation.
   */
  computeRedemption(balance, requestedPoints, subtotal) {
    const req = Math.floor(Number(requestedPoints) || 0);
    if (req <= 0) return { points: 0, discount: 0 };
    if (req < MIN_REDEEM) throw ApiError.badRequest(`Minimum redemption is ${MIN_REDEEM} points`);
    if (req > balance) throw ApiError.badRequest('Not enough points');
    // Cap discount so it never exceeds the subtotal.
    const maxBySubtotal = Math.floor(subtotal / BDT_PER_POINT);
    const points = Math.min(req, maxBySubtotal);
    return { points, discount: Math.round(points * BDT_PER_POINT) };
  },

  /** Deduct redeemed points and record the ledger entry (called after the order exists). */
  async applyRedemption(userId, points, orderId) {
    if (points <= 0) return;
    const user = await User.findById(userId);
    if (!user || user.loyaltyPoints < points) throw ApiError.badRequest('Not enough points');
    user.loyaltyPoints -= points;
    await user.save();
    await PointsTransaction.create({
      user: userId,
      type: 'redeem',
      points: -points,
      reason: 'Redeemed at checkout',
      order: orderId,
      balanceAfter: user.loyaltyPoints,
    });
  },

  /** Award points for a delivered order. Idempotent per order. */
  async award(userId, order) {
    if (!userId) return null;
    const already = await PointsTransaction.findOne({ user: userId, order: order._id, type: 'earn' }).lean();
    if (already) return null;
    const points = this.pointsForOrder(order.total);
    if (points <= 0) return null;

    const user = await User.findById(userId);
    if (!user) return null;
    user.loyaltyPoints += points;
    user.lifetimePoints += points;
    await user.save();
    await PointsTransaction.create({
      user: userId,
      type: 'earn',
      points,
      reason: `Order ${order.orderNumber} delivered`,
      order: order._id,
      balanceAfter: user.loyaltyPoints,
    });
    return points;
  },

  async summary(userId) {
    const user = await User.findById(userId).select('loyaltyPoints lifetimePoints').lean();
    if (!user) throw ApiError.notFound('User not found');
    const transactions = await PointsTransaction.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    return {
      balance: user.loyaltyPoints,
      lifetimePoints: user.lifetimePoints,
      valueBDT: Math.round(user.loyaltyPoints * BDT_PER_POINT),
      tier: tierFor(user.lifetimePoints),
      rates: { pointsPerBdt: POINTS_PER_BDT, bdtPerPoint: BDT_PER_POINT, minRedeem: MIN_REDEEM },
      transactions,
    };
  },
};
