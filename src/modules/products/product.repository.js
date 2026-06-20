import { Product } from './product.model.js';

export const productRepository = {
  create: (data) => Product.create(data),

  async paginate(filter, { page, limit, sort }) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      Product.find(filter).populate('category', 'name slug').sort(sort).skip(skip).limit(limit).lean(),
      Product.countDocuments(filter),
    ]);
    return { items, total };
  },

  findById: (id) => Product.findById(id).populate('category', 'name slug').lean(),
  findBySlug: (slug) => Product.findOne({ slug }).populate('category', 'name slug').lean(),
  updateById: (id, data) =>
    Product.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean(),
  deleteById: (id) => Product.findByIdAndDelete(id),

  // Atomic stock decrement used during checkout; returns null if insufficient stock.
  decrementStock: (id, qty) =>
    Product.findOneAndUpdate(
      { _id: id, stock: { $gte: qty } },
      { $inc: { stock: -qty } },
      { new: true }
    ),
};
