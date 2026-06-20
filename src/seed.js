import { connectDB, disconnectDB } from './config/db.js';
import { User } from './modules/users/user.model.js';
import { Category } from './modules/categories/category.model.js';
import { Product } from './modules/products/product.model.js';
import { Cart } from './modules/cart/cart.model.js';
import { Order } from './modules/orders/order.model.js';
import { Review } from './modules/reviews/review.model.js';

const IMG = (seed) => `https://picsum.photos/seed/${seed}/800/800`;

const categories = [
  { name: 'Fashion', slug: 'fashion', description: 'High-quality apparel & lifestyle', sortOrder: 1 },
  { name: 'Cosmetics', slug: 'cosmetics', description: 'Premium beauty & skincare', sortOrder: 2 },
  { name: 'Perfumes', slug: 'perfumes', description: 'Signature fragrances', sortOrder: 3 },
  { name: 'Mobile Accessories', slug: 'mobile-accessories', description: 'Tech for the modern life', sortOrder: 4 },
];

const productsByCat = {
  fashion: [
    { title: 'Matte Black Cashmere Overcoat', price: 8900, compareAtPrice: 11500, stock: 25, featured: true },
    { title: 'Royal Gold Silk Scarf', price: 2400, compareAtPrice: 3200, stock: 60, featured: true },
    { title: 'Premium Leather Belt', price: 1900, stock: 80 },
    { title: 'Tailored Linen Shirt', price: 2800, compareAtPrice: 3500, stock: 45 },
  ],
  cosmetics: [
    { title: 'Velvet Matte Lipstick — Noir', price: 1200, stock: 120, featured: true },
    { title: 'Radiance Vitamin-C Serum', price: 2600, compareAtPrice: 3100, stock: 70 },
    { title: '24K Gold Hydrating Face Mask', price: 1800, stock: 90 },
  ],
  perfumes: [
    { title: 'VelouraX Noir Eau de Parfum 100ml', price: 6500, compareAtPrice: 7800, stock: 40, featured: true },
    { title: 'Royal Oud Intense 75ml', price: 7200, stock: 30 },
    { title: 'Emerald Bloom for Her 90ml', price: 5400, compareAtPrice: 6200, stock: 50 },
  ],
  'mobile-accessories': [
    { title: 'Aramid Fiber Phone Case', price: 1600, stock: 150, featured: true },
    { title: 'Fast-Charge GaN Adapter 65W', price: 2900, compareAtPrice: 3400, stock: 100 },
    { title: 'Premium Braided USB-C Cable', price: 700, stock: 200 },
    { title: 'Wireless Charging Pad — Matte', price: 2200, stock: 75 },
  ],
};

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

async function run() {
  await connectDB();
  console.log('🌱  Seeding VelouraX database...');

  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
    Cart.deleteMany({}),
    Order.deleteMany({}),
    Review.deleteMany({}),
  ]);

  // Admin + demo customer
  const admin = new User({ name: 'VelouraX Admin', email: 'admin@velourax.com', role: 'super_admin', phone: '+8801700000000' });
  await admin.setPassword('Admin@1234');
  await admin.save();

  const customer = new User({
    name: 'Demo Customer',
    email: 'customer@velourax.com',
    role: 'user',
    phone: '+8801800000000',
    loyaltyPoints: 520, // starting balance so rewards/redemption can be demoed
    lifetimePoints: 520,
  });
  await customer.setPassword('Customer@1234');
  await customer.save();

  const createdCats = await Category.insertMany(categories);
  const catBySlug = Object.fromEntries(createdCats.map((c) => [c.slug, c]));

  const createdProducts = [];
  for (const [catSlug, items] of Object.entries(productsByCat)) {
    const category = catBySlug[catSlug];
    for (const item of items) {
      const slug = slugify(item.title);
      const product = await Product.create({
        title: item.title,
        slug,
        description: `${item.title} — part of the VelouraX premium collection. Crafted for those who value luxury, exclusivity and quality.`,
        category: category._id,
        price: item.price,
        compareAtPrice: item.compareAtPrice,
        stock: item.stock,
        images: [IMG(slug), IMG(`${slug}-2`)],
        thumbnail: IMG(slug),
        isFeatured: !!item.featured,
        tags: [catSlug, 'premium'],
      });
      createdProducts.push({ ...item, doc: product });
    }
  }

  // Seed real reviews for featured products, then recompute their rating/numReviews.
  const sampleReviews = [
    { name: 'Tahmid R.', rating: 5, title: 'Exceptional quality', comment: 'Exceeded my expectations — premium feel and fast delivery.', verifiedPurchase: true },
    { name: 'Nusrat J.', rating: 5, title: 'Absolutely love it', comment: 'Worth every taka. Will order again from VelouraX.', verifiedPurchase: true },
    { name: 'Sabbir A.', rating: 4, title: 'Great, minor packaging issue', comment: 'Product is excellent, packaging could be a bit sturdier.', verifiedPurchase: false },
    { name: 'Farhana K.', rating: 5, title: 'Luxurious', comment: 'Feels truly premium. Highly recommended.', verifiedPurchase: true },
  ];

  let reviewCount = 0;
  const featured = createdProducts.filter((p) => p.featured);
  for (const p of featured) {
    const n = 3 + (reviewCount % 2); // 3–4 reviews each
    const picks = sampleReviews.slice(0, n);
    let sum = 0;
    for (const r of picks) {
      await Review.create({ ...r, product: p.doc._id, user: r.verifiedPurchase ? customer._id : null });
      sum += r.rating;
      reviewCount += 1;
    }
    await Product.findByIdAndUpdate(p.doc._id, {
      rating: Math.round((sum / picks.length) * 10) / 10,
      numReviews: picks.length,
    });
  }

  console.log(`✅  Seeded ${createdCats.length} categories, ${createdProducts.length} products, ${reviewCount} reviews, 2 users.`);
  console.log('   Admin    → admin@velourax.com / Admin@1234');
  console.log('   Customer → customer@velourax.com / Customer@1234');
  await disconnectDB();
  process.exit(0);
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
