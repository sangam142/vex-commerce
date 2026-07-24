import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { SellerStore } from '../models/SellerStore';
import { Product } from '../models/Product';
import { User } from '../models/User';
import { slugify } from '../utils/slugify';
import * as analytics from '../services/analytics.service';
import { getPagination, buildMeta } from '../utils/pagination';
import { audit } from '../services/audit.service';

export const registerStore = asyncHandler(async (req, res) => {
  const existing = await SellerStore.findOne({ owner: req.user!._id });
  if (existing) throw ApiError.conflict('You already have a store');
  const store = await SellerStore.create({
    owner: req.user!._id,
    name: req.body.name,
    slug: slugify(req.body.name) + '-' + Math.floor(Math.random() * 1000),
    description: req.body.description,
    logo: req.body.logo,
  });
  if (req.user!.role === 'customer') await User.findByIdAndUpdate(req.user!._id, { role: 'seller' });
  audit({ actor: String(req.user!._id), action: 'store.create', entity: 'SellerStore', entityId: String(store._id) });
  res.status(201).json({ success: true, data: { store }, message: 'Store created. You are now a seller.' });
});

export const myStore = asyncHandler(async (req, res) => {
  const store = await SellerStore.findOne({ owner: req.user!._id });
  if (!store) throw ApiError.notFound('You have not created a store yet');
  res.json({ success: true, data: { store } });
});

export const myProducts = asyncHandler(async (req, res) => {
  const store = await SellerStore.findOne({ owner: req.user!._id });
  if (!store) throw ApiError.notFound('Create your store first');
  const { page, limit, skip } = getPagination(req.query as { page?: string; limit?: string }, 10);
  const filter = { store: store._id, deletedAt: null };
  const [items, total] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('category', 'name'),
    Product.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items, meta: buildMeta(total, page, limit) } });
});

export const restock = asyncHandler(async (req, res) => {
  const store = await SellerStore.findOne({ owner: req.user!._id });
  if (!store) throw ApiError.forbidden();
  const { productId, variantSku, quantity } = req.body as { productId: string; variantSku?: string; quantity: number };
  if (!quantity || quantity < 1) throw ApiError.badRequest('Quantity must be at least 1');
  const product = await Product.findOne({ _id: productId, store: store._id });
  if (!product) throw ApiError.notFound('Product not found in your store');
  if (variantSku) {
    await Product.updateOne({ _id: productId, 'variants.sku': variantSku }, { $inc: { 'variants.$.stock': quantity, stock: quantity } });
  } else {
    await Product.updateOne({ _id: productId }, { $inc: { stock: quantity } });
  }
  const { InventoryTransaction } = await import('../models/InventoryTransaction');
  await InventoryTransaction.create({ product: productId, store: store._id, variantSku, change: quantity, reason: 'restock' });
  res.json({ success: true, message: 'Stock updated' });
});

export const dashboard = asyncHandler(async (req, res) => {
  const store = await SellerStore.findOne({ owner: req.user!._id });
  if (!store) throw ApiError.notFound('Create your store first');
  const storeId = String(store._id);
  const [summary, revenue, top] = await Promise.all([
    analytics.sellerSummary(storeId),
    analytics.revenueByDay(30, storeId),
    analytics.topProducts(5, storeId),
  ]);
  res.json({ success: true, data: { summary: { ...summary, balance: store.balance, totalEarnings: store.totalEarnings }, revenueByDay: revenue, topProducts: top } });
});

export const withdraw = asyncHandler(async (req, res) => {
  const store = await SellerStore.findOne({ owner: req.user!._id });
  if (!store) throw ApiError.notFound('Create your store first');
  const amount = Number(req.body.amount);
  if (!amount || amount <= 0) throw ApiError.badRequest('Enter a valid amount');
  if (amount > store.balance) throw ApiError.badRequest('Amount exceeds your available balance');
  store.balance -= amount;
  store.payouts.push({ amount, requestedAt: new Date(), status: 'pending' });
  await store.save();
  audit({ actor: String(req.user!._id), action: 'store.withdraw', entity: 'SellerStore', entityId: String(store._id), meta: { amount } });
  res.json({ success: true, message: 'Withdrawal requested', data: { balance: store.balance, payouts: store.payouts } });
});
