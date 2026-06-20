import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const ROLES = ['user', 'admin', 'super_admin', 'manager', 'support'];

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, default: 'Home' },
    line1: { type: String, required: true },
    area: String,
    city: { type: String, required: true },
    district: String,
    postcode: String,
    phone: { type: String, required: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'user' },
    addresses: [addressSchema],
    isActive: { type: Boolean, default: true },

    // Loyalty (spec §11)
    loyaltyPoints: { type: Number, default: 0 }, // current redeemable balance
    lifetimePoints: { type: Number, default: 0 }, // total ever earned (drives tier)
  },
  { timestamps: true }
);

userSchema.methods.setPassword = async function setPassword(plain) {
  // Bcrypt with salt rounds: 12 (spec §7.2)
  this.passwordHash = await bcrypt.hash(plain, 12);
};

userSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  const { _id, name, email, phone, role, addresses, loyaltyPoints, lifetimePoints, createdAt } = this;
  return { id: _id, name, email, phone, role, addresses, loyaltyPoints, lifetimePoints, createdAt };
};

export const User = mongoose.model('User', userSchema);
