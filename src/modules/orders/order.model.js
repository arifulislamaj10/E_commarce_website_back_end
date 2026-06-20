import mongoose from 'mongoose';

export const ORDER_STATUS = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'FAILED'];
export const PAYMENT_METHODS = ['COD', 'bKash', 'Nagad', 'SSLCommerz'];
export const PAYMENT_STATUS = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'];

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    title: { type: String, required: true }, // snapshot
    slug: String,
    thumbnail: String,
    price: { type: Number, required: true }, // unit price snapshot (BDT)
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true },
  },
  { _id: false }
);

const shippingSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: String,
    line1: { type: String, required: true },
    area: String,
    city: { type: String, required: true },
    district: String,
    postcode: String,
    notes: String,
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, // null = guest
    isGuest: { type: Boolean, default: false },

    items: { type: [orderItemSchema], required: true },
    shipping: { type: shippingSchema, required: true },

    subtotal: { type: Number, required: true },
    shippingFee: { type: Number, default: 0 },
    discount: { type: Number, default: 0 }, // from redeemed loyalty points
    pointsRedeemed: { type: Number, default: 0 },
    pointsEarned: { type: Number, default: 0 }, // credited on delivery
    total: { type: Number, required: true },
    currency: { type: String, default: 'BDT' },

    paymentMethod: { type: String, enum: PAYMENT_METHODS, required: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUS, default: 'PENDING' },
    status: { type: String, enum: ORDER_STATUS, default: 'PENDING' },

    statusHistory: [
      {
        status: String,
        at: { type: Date, default: Date.now },
        note: String,
      },
    ],
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });

export const Order = mongoose.model('Order', orderSchema);
