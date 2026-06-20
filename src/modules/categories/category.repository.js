import { Category } from './category.model.js';

export const categoryRepository = {
  create: (data) => Category.create(data),
  findAll: (filter = {}) => Category.find(filter).sort({ sortOrder: 1, name: 1 }).lean(),
  findById: (id) => Category.findById(id).lean(),
  findBySlug: (slug) => Category.findOne({ slug }).lean(),
  updateById: (id, data) => Category.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean(),
  deleteById: (id) => Category.findByIdAndDelete(id),
};
