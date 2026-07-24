import mongoose, { Schema, Types } from 'mongoose';

export interface IVariant {
  sku: string;
  attributes: { name: string; value: string }[];
  price: number;
  mrp: number;
  stock: number;
  reservedStock: number;
  barcode?: string;
}

export interface IProduct {
  name: string;
  slug: string;
  description: string;
  store: Types.ObjectId;
  category: Types.ObjectId;
  brand?: Types.ObjectId;
  images: string[];
  tags: string[];
  basePrice: number;
  mrp: number;
  stock: number;
  reservedStock: number;
  sku: string;
  variants: IVariant[];
  attributeOptions: { name: string; values: string[] }[];
  ratingAvg: number;
  ratingCount: number;
  soldCount: number;
  lowStockThreshold: number;
  isActive: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const variantSchema = new Schema<IVariant>(
  {
    sku: { type: String, required: true },
    attributes: [{ name: String, value: String }],
    price: { type: Number, required: true },
    mrp: { type: Number, required: true },
    stock: { type: Number, default: 0 },
    reservedStock: { type: Number, default: 0 },
    barcode: String,
  },
  { _id: false }
);

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    store: { type: Schema.Types.ObjectId, ref: 'SellerStore', required: true, index: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    brand: { type: Schema.Types.ObjectId, ref: 'Brand', index: true },
    images: [String],
    tags: [String],
    basePrice: { type: Number, required: true, min: 0 },
    mrp: { type: Number, required: true, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    reservedStock: { type: Number, default: 0 },
    sku: { type: String, required: true },
    variants: [variantSchema],
    attributeOptions: [{ name: String, values: [String] }],
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    soldCount: { type: Number, default: 0, index: true },
    lowStockThreshold: { type: Number, default: 5 },
    isActive: { type: Boolean, default: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true, optimisticConcurrency: true }
);

productSchema.index({ name: 'text', description: 'text', tags: 'text' }, { weights: { name: 10, tags: 5, description: 1 } });
productSchema.index({ basePrice: 1 });
productSchema.index({ createdAt: -1 });

export const Product = mongoose.model<IProduct>('Product', productSchema);
