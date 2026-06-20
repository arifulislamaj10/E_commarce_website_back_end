import mongoose from 'mongoose';

const pointsTxnSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['earn', 'redeem', 'adjust'], required: true },
    points: { type: Number, required: true }, // +earned / -redeemed
    reason: { type: String, required: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    balanceAfter: { type: Number, required: true },
  },
  { timestamps: true }
);

pointsTxnSchema.index({ user: 1, createdAt: -1 });

export const PointsTransaction = mongoose.model('PointsTransaction', pointsTxnSchema);
