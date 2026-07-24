import mongoose, { Schema, Types } from 'mongoose';

export const ORDER_STATUSES = [
  'pending', 'confirmed', 'packed', 'shipped', 'out_for_delivery',
  'delivered', 'cancelled', 'returned', 'refunded',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface IOrderItem {
  product: Types.ObjectId;
  store: Types.ObjectId;
  name: string;
  image?: string;
  variantSku?: string;
  variantLabel?: string;
  price: number;
  quantity: number;
}

export interface IOrder {
  orderNumber: string;
  user: Types.ObjectId;
  items: IOrderItem[];
  shippingAddress: Record<string, string>;
  billingAddress?: Record<string, string>;
  subtotal: number;
  discount: number;
  couponCode?: string;
  tax: number;
  shippingFee: number;
  total: number;
  paymentMethod: 'cod' | 'mock' | 'stripe';
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded' | 'partially_refunded';
  status: OrderStatus;
  statusHistory: { status: OrderStatus; at: Date; note?: string }[];
  returnRequest?: { reason: string; requestedAt: Date; status: 'requested' | 'approved' | 'rejected' } | null;
  cancelReason?: string;
  refundedAmount: number;
  deliveredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<IOrderItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    store: { type: Schema.Types.ObjectId, ref: 'SellerStore', required: true, index: true },
    name: { type: String, required: true },
    image: String,
    variantSku: String,
    variantLabel: String,
    price: { type: Number, required: true },
    quantity: { type: Number, required: true },
  },
  { _id: false }
);

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: [orderItemSchema],
    shippingAddress: { type: Schema.Types.Mixed, required: true },
    billingAddress: Schema.Types.Mixed,
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    couponCode: String,
    tax: { type: Number, default: 0 },
    shippingFee: { type: Number, default: 0 },
    total: { type: Number, required: true },
    paymentMethod: { type: String, enum: ['cod', 'mock', 'stripe'], required: true },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded', 'partially_refunded'], default: 'pending' },
    status: { type: String, enum: ORDER_STATUSES, default: 'pending', index: true },
    statusHistory: [{ status: { type: String, enum: ORDER_STATUSES }, at: { type: Date, default: Date.now }, note: String }],
    returnRequest: {
      type: { reason: String, requestedAt: Date, status: { type: String, enum: ['requested', 'approved', 'rejected'] } },
      default: null,
    },
    cancelReason: String,
    refundedAmount: { type: Number, default: 0 },
    deliveredAt: Date,
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });

export const Order = mongoose.model<IOrder>('Order', orderSchema);
