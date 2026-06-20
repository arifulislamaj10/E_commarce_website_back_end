import ApiError from '../../utils/ApiError.js';
import { categoryRepository } from './category.repository.js';

const slugify = (s) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export const categoryService = {
  list: ({ activeOnly = true } = {}) =>
    categoryRepository.findAll(activeOnly ? { isActive: true } : {}),

  async getBySlug(slug) {
    const category = await categoryRepository.findBySlug(slug);
    if (!category) throw ApiError.notFound('Category not found');
    return category;
  },

  create(data) {
    return categoryRepository.create({ ...data, slug: data.slug || slugify(data.name) });
  },

  async update(id, data) {
    const updated = await categoryRepository.updateById(id, data);
    if (!updated) throw ApiError.notFound('Category not found');
    return updated;
  },

  async remove(id) {
    const deleted = await categoryRepository.deleteById(id);
    if (!deleted) throw ApiError.notFound('Category not found');
    return { id };
  },
};
