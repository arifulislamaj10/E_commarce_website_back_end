import mongoose from 'mongoose';

const variantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true }, // e.g. "Size", "Color"
    value: { type: String, required: true }, // e.g. "M", "Royal Gold"
    sku: String,
    stock: { type: Number, default: 0, min: 0 },
    priceDelta: { type: Number, default: 0 },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: '' },
    brand: { type: String, default: 'VelouraX' },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },

    price: { type: Number, required: true, min: 0 }, // BDT
    compareAtPrice: { type: Number, min: 0 }, // original / strike-through price
    currency: { type: String, default: 'BDT' },

    images: [{ type: String }],
    thumbnail: String,

    stock: { type: Number, default: 0, min: 0 },
    variants: [variantSchema],

    tags: [String],
    rating: { type: Number, default: 0, min: 0, max: 5 },
    numReviews: { type: Number, default: 0 },

    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Text index supports the search endpoint (ElasticSearch is the Phase-2 upgrade per spec §3.4)
productSchema.index({ title: 'text', description: 'text', tags: 'text' });
productSchema.index({ category: 1, isActive: 1 });

export const Product = mongoose.model('Product', productSchema);
