import mongoose from 'mongoose';
import ApiError from '../../utils/ApiError.js';
import { reviewRepository } from './review.repository.js';
import { Review } from './review.model.js';
import { Product } from '../products/product.model.js';
import { Order } from '../orders/order.model.js';
import { User } from '../users/user.model.js';

const PURCHASED_STATUSES = ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

/** Recompute a product's denormalised rating + numReviews from approved reviews. */
async function recomputeProductRating(productId) {
  const [agg] = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(productId), isApproved: true } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Product.findByIdAndUpdate(productId, {
    rating: agg ? Math.round(agg.avg * 10) / 10 : 0,
    numReviews: agg ? agg.count : 0,
  });
}

async function hasPurchased(userId, productId) {
  if (!userId) return false;
  const order = await Order.findOne({
    user: userId,
    'items.product': productId,
    status: { $in: PURCHASED_STATUSES },
  }).select('_id').lean();
  return !!order;
}

export const reviewService = {
  /**
   * Create or update a review. Authenticated users get one review per product
   * (updated in place) and a verified-purchase badge; guests submit by name.
   */
  async submit({ productId, user, body }) {
    if (!mongoose.isValidObjectId(productId)) throw ApiError.badRequest('Invalid product id');
    const product = await Product.findById(productId).select('_id isActive').lean();
    if (!product || !product.isActive) throw ApiError.notFound('Product not found');

    // Authed users review under their account name (JWT only carries id+role,
    // so look it up); guests must supply a name.
    let accountName = '';
    if (user?.id) {
      const account = await User.findById(user.id).select('name').lean();
      accountName = account?.name || '';
    }
    const name = (accountName || body.name || '').trim();
    if (!name) throw ApiError.badRequest('Name is required');

    const payload = {
      product: productId,
      rating: body.rating,
      title: body.title,
      comment: body.comment,
      name,
    };

    let review;
    if (user?.id) {
      payload.verifiedPurchase = await hasPurchased(user.id, productId);
      const existing = await reviewRepository.findOneByUserProduct(productId, user.id);
      if (existing) {
        Object.assign(existing, payload);
        review = await existing.save();
      } else {
        review = await reviewRepository.create({ ...payload, user: user.id });
      }
    } else {
      review = await reviewRepository.create({ ...payload, user: null, verifiedPurchase: false });
    }

    await recomputeProductRating(productId);
    return review.toObject();
  },

  async listForProduct(productId, { page = 1, limit = 10 }) {
    if (!mongoose.isValidObjectId(productId)) throw ApiError.badRequest('Invalid product id');
    const { items, total } = await reviewRepository.listApproved(productId, { page, limit });
    const distRaw = await reviewRepository.summary(new mongoose.Types.ObjectId(productId));

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let sum = 0;
    let count = 0;
    for (const row of distRaw) {
      distribution[row._id] = row.count;
      sum += row._id * row.count;
      count += row.count;
    }

    return {
      items,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
      summary: {
        average: count ? Math.round((sum / count) * 10) / 10 : 0,
        count,
        distribution,
      },
    };
  },

  // Public testimonials — recent approved high-rating reviews with a comment.
  highlights: (limit = 8) =>
    Review.find({ isApproved: true, rating: { $gte: 4 }, comment: { $nin: [null, ''] } })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('product', 'title slug thumbnail')
      .lean(),

  // ── Admin moderation ──
  async adminList({ page = 1, limit = 20, approved }) {
    const { items, total } = await reviewRepository.adminList({ page, limit, approved });
    return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } };
  },

  async setApproval(id, isApproved) {
    const review = await reviewRepository.updateById(id, { isApproved });
    if (!review) throw ApiError.notFound('Review not found');
    await recomputeProductRating(review.product);
    return review.toObject();
  },

  async remove(id) {
    const review = await reviewRepository.findById(id);
    if (!review) throw ApiError.notFound('Review not found');
    const productId = review.product;
    await reviewRepository.deleteById(id);
    await recomputeProductRating(productId);
    return { id };
  },
};
