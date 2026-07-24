import mongoose, { Schema, Types } from 'mongoose';

export interface IPayment {
  order: Types.ObjectId;
  user: Types.ObjectId;
  provider: 'cod' | 'mock' | 'stripe';
  amount: number;
  currency: string;
  status: 'created' | 'succeeded' | 'failed' | 'refunded' | 'partially_refunded';
  providerRef?: string;
  idempotencyKey: string;
  attempts: number;
  refunds: { amount: number; at: Date; reason?: string }[];
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    order: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    provider: { type: String, enum: ['cod', 'mock', 'stripe'], required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    status: { type: String, enum: ['created', 'succeeded', 'failed', 'refunded', 'partially_refunded'], default: 'created' },
    providerRef: String,
    idempotencyKey: { type: String, required: true, unique: true },
    attempts: { type: Number, default: 0 },
    refunds: [{ amount: Number, at: { type: Date, default: Date.now }, reason: String }],
  },
  { timestamps: true }
);

export const Payment = mongoose.model<IPayment>('Payment', paymentSchema);
