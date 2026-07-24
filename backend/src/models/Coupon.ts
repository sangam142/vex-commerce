import mongoose, { Schema, Types } from 'mongoose';

export interface ICoupon {
  code: string;
  type: 'flat' | 'percent';
  value: number;
  minCartValue: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  perUserLimit: number;
  usedBy: { user: Types.ObjectId; count: number }[];
  expiresAt: Date;
  scope: 'platform' | 'seller' | 'referral';
  store?: Types.ObjectId;
  isActive: boolean;
}

const couponSchema = new Schema<ICoupon>(
  {
    code: { type: String, required: true, unique: true, uppercase: true },
    type: { type: String, enum: ['flat', 'percent'], required: true },
    value: { type: Number, required: true, min: 0 },
    minCartValue: { type: Number, default: 0 },
    maxDiscount: Number,
    usageLimit: { type: Number, default: 1000 },
    usedCount: { type: Number, default: 0 },
    perUserLimit: { type: Number, default: 5 },
    usedBy: [{ user: { type: Schema.Types.ObjectId, ref: 'User' }, count: Number }],
    expiresAt: { type: Date, required: true },
    scope: { type: String, enum: ['platform', 'seller', 'referral'], default: 'platform' },
    store: { type: Schema.Types.ObjectId, ref: 'SellerStore' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Coupon = mongoose.model<ICoupon>('Coupon', couponSchema);
