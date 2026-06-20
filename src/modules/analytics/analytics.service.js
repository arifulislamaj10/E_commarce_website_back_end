import { Order } from '../orders/order.model.js';
import { Product } from '../products/product.model.js';
import { User } from '../users/user.model.js';

const LOW_STOCK_THRESHOLD = 10;

export const analyticsService = {
  async dashboard() {
    const [
      revenueAgg,
      statusAgg,
      orderCount,
      productCount,
      lowStock,
      customerCount,
      recentOrders,
    ] = await Promise.all([
      // Revenue excludes cancelled/failed orders
      Order.aggregate([
        { $match: { status: { $nin: ['CANCELLED', 'FAILED'] } } },
        { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Order.countDocuments(),
      Product.countDocuments(),
      Product.countDocuments({ stock: { $lt: LOW_STOCK_THRESHOLD }, isActive: true }),
      User.countDocuments({ role: 'user' }),
      Order.find().sort({ createdAt: -1 }).limit(8).lean(),
    ]);

    const byStatus = Object.fromEntries(statusAgg.map((s) => [s._id, s.count]));

    return {
      revenue: revenueAgg[0]?.total || 0,
      paidOrders: revenueAgg[0]?.count || 0,
      orderCount,
      productCount,
      lowStock,
      customerCount,
      byStatus,
      averageOrderValue: revenueAgg[0]?.count ? Math.round(revenueAgg[0].total / revenueAgg[0].count) : 0,
      recentOrders: recentOrders.map((o) => ({
        id: o._id,
        orderNumber: o.orderNumber,
        customer: o.shipping?.name,
        total: o.total,
        status: o.status,
        paymentMethod: o.paymentMethod,
        createdAt: o.createdAt,
      })),
    };
  },
};
