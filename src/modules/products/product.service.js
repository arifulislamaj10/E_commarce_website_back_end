import ApiError from '../../utils/ApiError.js';
import { productRepository } from './product.repository.js';
import { Category } from '../categories/category.model.js';

const slugify = (s) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const SORT_MAP = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  rating: { rating: -1 },
  featured: { isFeatured: -1, createdAt: -1 },
};

export const productService = {
  async list(query) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(60, Math.max(1, Number(query.limit) || 12));

    const filter = { isActive: true };

    if (query.category) {
      const cat = await Category.findOne({ slug: query.category }).select('_id').lean();
      filter.category = cat ? cat._id : null; // unknown slug → no results
    }
    if (query.featured === 'true') filter.isFeatured = true;
    if (query.minPrice || query.maxPrice) {
      filter.price = {};
      if (query.minPrice) filter.price.$gte = Number(query.minPrice);
      if (query.maxPrice) filter.price.$lte = Number(query.maxPrice);
    }
    if (query.q) filter.$text = { $search: query.q };

    const sort = SORT_MAP[query.sort] || SORT_MAP.newest;
    const { items, total } = await productRepository.paginate(filter, { page, limit, sort });

    return {
      items,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
    };
  },

  async getBySlug(slug) {
    const product = await productRepository.findBySlug(slug);
    if (!product || !product.isActive) throw ApiError.notFound('Product not found');
    return product;
  },

  // Admin listing — includes inactive products, optional text search.
  async adminList(query) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const filter = {};
    if (query.q) filter.$text = { $search: query.q };
    const { items, total } = await productRepository.paginate(filter, {
      page,
      limit,
      sort: { createdAt: -1 },
    });
    return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } };
  },

  create(data) {
    return productRepository.create({ ...data, slug: data.slug || slugify(data.title) });
  },

  async update(id, data) {
    const updated = await productRepository.updateById(id, data);
    if (!updated) throw ApiError.notFound('Product not found');
    return updated;
  },

  async remove(id) {
    const deleted = await productRepository.deleteById(id);
    if (!deleted) throw ApiError.notFound('Product not found');
    return { id };
  },
};
