import { z } from 'zod';
import { ORDER_STATUSES } from '../models/Order';

export const registerSchema = z.object({
  name: z.string().min(2).max(60),
  email: z.string().email(),
  password: z.string().min(8).max(72),
  role: z.enum(['customer', 'seller']).default('customer'),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const twoFactorSchema = z.object({
  twoFactorToken: z.string(),
  code: z.string().length(6),
});

export const forgotPasswordSchema = z.object({ email: z.string().email() });

export const resetPasswordSchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6),
  newPassword: z.string().min(8).max(72),
});

const variantSchema = z.object({
  attributes: z.array(z.object({ name: z.string(), value: z.string() })).min(1),
  price: z.number().positive(),
  mrp: z.number().positive(),
  stock: z.number().int().min(0),
});

export const productCreateSchema = z.object({
  name: z.string().min(3).max(140),
  description: z.string().min(10),
  category: z.string(),
  brand: z.string().optional(),
  images: z.array(z.string().url()).min(1).max(8),
  tags: z.array(z.string()).max(10).default([]),
  basePrice: z.number().positive(),
  mrp: z.number().positive(),
  stock: z.number().int().min(0),
  variants: z.array(variantSchema).max(50).default([]),
  attributeOptions: z.array(z.object({ name: z.string(), values: z.array(z.string()) })).default([]),
  lowStockThreshold: z.number().int().min(0).default(5),
});

export const productUpdateSchema = productCreateSchema.partial();

export const cartAddSchema = z.object({
  productId: z.string(),
  variantSku: z.string().optional(),
  quantity: z.number().int().min(1).max(10).default(1),
});

export const cartUpdateSchema = z.object({
  productId: z.string(),
  variantSku: z.string().optional(),
  quantity: z.number().int().min(0).max(10),
});

export const addressSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(8).max(15),
  line1: z.string().min(3),
  line2: z.string().optional(),
  city: z.string().min(2),
  state: z.string().min(2),
  pincode: z.string().min(4).max(10),
  country: z.string().default('India'),
  isDefault: z.boolean().default(false),
});

export const checkoutSchema = z.object({
  shippingAddress: addressSchema.omit({ isDefault: true }),
  paymentMethod: z.enum(['cod', 'mock', 'stripe']),
  couponCode: z.string().optional(),
});

export const orderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().optional(),
});

export const couponSchema = z.object({
  code: z.string().min(3).max(20),
  type: z.enum(['flat', 'percent']),
  value: z.number().positive(),
  minCartValue: z.number().min(0).default(0),
  maxDiscount: z.number().positive().optional(),
  usageLimit: z.number().int().positive().default(1000),
  perUserLimit: z.number().int().positive().default(5),
  expiresAt: z.string().transform((s) => new Date(s)),
  scope: z.enum(['platform', 'seller', 'referral']).default('platform'),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional(),
  comment: z.string().min(3).max(2000),
  photos: z.array(z.string().url()).max(5).default([]),
});

export const storeSchema = z.object({
  name: z.string().min(3).max(60),
  description: z.string().max(500).optional(),
  logo: z.string().url().optional(),
});

export const ticketSchema = z.object({
  subject: z.string().min(5).max(140),
  message: z.string().min(5).max(2000),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
});
