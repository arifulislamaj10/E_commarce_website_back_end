import { Review } from './review.model.js';

export const reviewRepository = {
  create: (data) => Review.create(data),
  findOneByUserProduct: (product, user) => Review.findOne({ product, user }),
  findById: (id) => Review.findById(id),

  async listApproved(product, { page, limit }) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      Review.find({ product, isApproved: true }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Review.countDocuments({ product, isApproved: true }),
    ]);
    return { items, total };
  },

  // Rating distribution + average over approved reviews (for the summary widget).
  summary: (product) =>
    Review.aggregate([
      { $match: { product, isApproved: true } },
      {
        $group: {
          _id: '$rating',
          count: { $sum: 1 },
        },
      },
    ]),

  async adminList({ page, limit, approved }) {
    const filter = {};
    if (approved === 'true') filter.isApproved = true;
    if (approved === 'false') filter.isApproved = false;
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      Review.find(filter).populate('product', 'title slug').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Review.countDocuments(filter),
    ]);
    return { items, total };
  },

  updateById: (id, data) => Review.findByIdAndUpdate(id, data, { new: true }),
  deleteById: (id) => Review.findByIdAndDelete(id),
};
