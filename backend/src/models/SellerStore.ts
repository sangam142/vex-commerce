import mongoose, { Schema, Types } from 'mongoose';

export interface ISellerStore {
  owner: Types.ObjectId;
  name: string;
  slug: string;
  description?: string;
  logo?: string;
  isApproved: boolean;
  rating: number;
  balance: number;
  totalEarnings: number;
  payouts: { amount: number; requestedAt: Date; status: 'pending' | 'paid' }[];
  createdAt: Date;
  updatedAt: Date;
}

const storeSchema = new Schema<ISellerStore>(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: String,
    logo: String,
    isApproved: { type: Boolean, default: true },
    rating: { type: Number, default: 0 },
    balance: { type: Number, default: 0 },
    totalEarnings: { type: Number, default: 0 },
    payouts: [
      {
        amount: Number,
        requestedAt: { type: Date, default: Date.now },
        status: { type: String, enum: ['pending', 'paid'], default: 'pending' },
      },
    ],
  },
  { timestamps: true }
);

export const SellerStore = mongoose.model<ISellerStore>('SellerStore', storeSchema);
