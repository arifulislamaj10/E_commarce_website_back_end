import { Cart } from './cart.model.js';
import { Product } from '../products/product.model.js';
import ApiError from '../../utils/ApiError.js';

/** Build a priced cart view by joining stored items against live product data. */
async function buildView(cart) {
  if (!cart || cart.items.length === 0) {
    return { items: [], subtotal: 0, itemCount: 0 };
  }
  const ids = cart.items.map((i) => i.product);
  const products = await Product.find({ _id: { $in: ids }, isActive: true }).lean();
  const byId = new Map(products.map((p) => [p._id.toString(), p]));

  const items = [];
  let subtotal = 0;
  for (const item of cart.items) {
    const p = byId.get(item.product.toString());
    if (!p) continue; // product removed/deactivated — drop silently
    const lineTotal = p.price * item.quantity;
    subtotal += lineTotal;
    items.push({
      productId: p._id,
      slug: p.slug,
      title: p.title,
      thumbnail: p.thumbnail || p.images?.[0] || null,
      price: p.price,
      quantity: item.quantity,
      stock: p.stock,
      lineTotal,
    });
  }
  return { items, subtotal, itemCount: items.reduce((n, i) => n + i.quantity, 0) };
}

export const cartService = {
  async get(userId) {
    const cart = await Cart.findOne({ user: userId });
    return buildView(cart);
  },

  async addItem(userId, { productId, quantity = 1, variantId = null }) {
    const product = await Product.findById(productId);
    if (!product || !product.isActive) throw ApiError.notFound('Product not found');

    const cart = (await Cart.findOne({ user: userId })) || new Cart({ user: userId, items: [] });
    const existing = cart.items.find((i) => i.product.toString() === productId);
    if (existing) existing.quantity += quantity;
    else cart.items.push({ product: productId, quantity, variantId });
    await cart.save();
    return buildView(cart);
  },

  async updateItem(userId, productId, quantity) {
    const cart = await Cart.findOne({ user: userId });
    if (!cart) throw ApiError.notFound('Cart is empty');
    const item = cart.items.find((i) => i.product.toString() === productId);
    if (!item) throw ApiError.notFound('Item not in cart');
    if (quantity <= 0) cart.items = cart.items.filter((i) => i.product.toString() !== productId);
    else item.quantity = quantity;
    await cart.save();
    return buildView(cart);
  },

  async removeItem(userId, productId) {
    const cart = await Cart.findOne({ user: userId });
    if (!cart) return buildView(null);
    cart.items = cart.items.filter((i) => i.product.toString() !== productId);
    await cart.save();
    return buildView(cart);
  },

  async clear(userId) {
    await Cart.findOneAndUpdate({ user: userId }, { items: [] });
    return buildView(null);
  },
};
