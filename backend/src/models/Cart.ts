import mongoose, { Schema, Types } from 'mongoose';

export interface ICartItem {
  product: Types.ObjectId;
  variantSku?: string;
  quantity: number;
}

export interface ICart {
  user?: Types.ObjectId | null;
  guestId?: string | null;
  items: ICartItem[];
  savedForLater: ICartItem[];
  updatedAt: Date;
  createdAt: Date;
}

const itemSchema = new Schema<ICartItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    variantSku: String,
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const cartSchema = new Schema<ICart>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', index: true, default: null },
    guestId: { type: String, index: true, default: null },
    items: [itemSchema],
    savedForLater: [itemSchema],
  },
  { timestamps: true }
);

cartSchema.index({ updatedAt: 1 });

export const Cart = mongoose.model<ICart>('Cart', cartSchema);
