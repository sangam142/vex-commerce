export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'customer' | 'seller' | 'admin' | 'delivery' | 'support';
  avatar?: string;
  isEmailVerified: boolean;
  twoFactorEnabled: boolean;
  isActive: boolean;
  oauthAccounts?: { provider: 'google' | 'github'; linkedAt: string }[];
  createdAt: string;
}

export interface Ref { _id: string; name: string; slug: string }

export interface Variant {
  sku: string;
  attributes: { name: string; value: string }[];
  price: number;
  mrp: number;
  stock: number;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  images: string[];
  tags: string[];
  basePrice: number;
  mrp: number;
  stock: number;
  variants: Variant[];
  attributeOptions: { name: string; values: string[] }[];
  ratingAvg: number;
  ratingCount: number;
  soldCount: number;
  category?: Ref;
  brand?: Ref;
  store?: Ref & { rating?: number };
  createdAt: string;
}

export interface CartItem {
  product: string;
  name: string;
  slug: string;
  image?: string;
  variantSku?: string;
  variantLabel?: string;
  price: number;
  mrp: number;
  quantity: number;
  stock: number;
  store: string;
  storeName?: string;
}

export interface Address {
  _id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  isDefault: boolean;
}

export type OrderStatus = 'pending' | 'confirmed' | 'packed' | 'shipped' | 'out_for_delivery' | 'delivered' | 'cancelled' | 'returned' | 'refunded';

export interface Order {
  _id: string;
  orderNumber: string;
  items: { product: string; name: string; image?: string; variantLabel?: string; price: number; quantity: number }[];
  shippingAddress: Record<string, string>;
  subtotal: number;
  discount: number;
  couponCode?: string;
  tax: number;
  shippingFee: number;
  total: number;
  paymentMethod: 'cod' | 'mock' | 'stripe';
  paymentStatus: string;
  status: OrderStatus;
  statusHistory: { status: OrderStatus; at: string; note?: string }[];
  returnRequest?: { reason: string; status: string } | null;
  refundedAmount: number;
  createdAt: string;
  user?: { name: string; email: string };
}

export interface Review {
  _id: string;
  rating: number;
  title?: string;
  comment: string;
  isVerifiedPurchase: boolean;
  helpfulVotes: string[];
  user?: { name: string; avatar?: string };
  createdAt: string;
}

export interface Notification {
  _id: string;
  type: string;
  title: string;
  body: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface Coupon {
  _id: string;
  code: string;
  type: 'flat' | 'percent';
  value: number;
  minCartValue: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  expiresAt: string;
  isActive: boolean;
}

export interface Meta { total: number; page: number; limit: number; pages: number }
