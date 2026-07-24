import mongoose, { Schema, Types } from 'mongoose';

export interface IInventoryTransaction {
  product: Types.ObjectId;
  store: Types.ObjectId;
  variantSku?: string;
  change: number;
  reason: 'order' | 'restock' | 'cancel' | 'return' | 'manual';
  ref?: string;
  createdAt: Date;
}

const invSchema = new Schema<IInventoryTransaction>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    store: { type: Schema.Types.ObjectId, ref: 'SellerStore', required: true, index: true },
    variantSku: String,
    change: { type: Number, required: true },
    reason: { type: String, enum: ['order', 'restock', 'cancel', 'return', 'manual'], required: true },
    ref: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const InventoryTransaction = mongoose.model<IInventoryTransaction>('InventoryTransaction', invSchema);
