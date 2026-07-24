import { Request } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { Product } from '../models/Product';
import { Wishlist } from '../models/Wishlist';
import * as cartService from '../services/cart.service';

const identity = (req: Request) => ({
  userId: req.user ? String(req.user._id) : undefined,
  guestId: (req.headers['x-guest-id'] as string) || undefined,
});

export const getCart = asyncHandler(async (req, res) => {
  const { userId, guestId } = identity(req);
  if (!userId && !guestId) return res.json({ success: true, data: { items: [], savedForLater: [], subtotal: 0 } });
  const cart = await cartService.getOrCreateCart(userId, guestId);
  const { items, subtotal } = await cartService.priceCart(cart.items);
  const { items: saved } = await cartService.priceCart(cart.savedForLater);
  res.json({ success: true, data: { items, savedForLater: saved, subtotal } });
});

export const addItem = asyncHandler(async (req, res) => {
  const { userId, guestId } = identity(req);
  const { productId, variantSku, quantity } = req.body;
  const product = await Product.findById(productId);
  if (!product || !product.isActive || product.deletedAt) throw ApiError.notFound('Product unavailable');
  if (variantSku && !product.variants.some((v) => v.sku === variantSku)) throw ApiError.badRequest('Unknown variant');
  const cart = await cartService.getOrCreateCart(userId, guestId);
  const existing = cart.items.find((i) => String(i.product) === productId && i.variantSku === variantSku);
  if (existing) existing.quantity = Math.min(existing.quantity + quantity, 10);
  else cart.items.push({ product: productId, variantSku, quantity });
  await cart.save();
  res.status(201).json({ success: true, message: 'Added to cart' });
});

export const updateItem = asyncHandler(async (req, res) => {
  const { userId, guestId } = identity(req);
  const { productId, variantSku, quantity } = req.body;
  const cart = await cartService.getOrCreateCart(userId, guestId);
  const idx = cart.items.findIndex((i) => String(i.product) === productId && i.variantSku === variantSku);
  if (idx === -1) throw ApiError.notFound('Item not in cart');
  if (quantity === 0) cart.items.splice(idx, 1);
  else cart.items[idx].quantity = quantity;
  await cart.save();
  res.json({ success: true, message: 'Cart updated' });
});

export const saveForLater = asyncHandler(async (req, res) => {
  const { userId, guestId } = identity(req);
  const { productId, variantSku } = req.body;
  const cart = await cartService.getOrCreateCart(userId, guestId);
  const idx = cart.items.findIndex((i) => String(i.product) === productId && i.variantSku === variantSku);
  if (idx === -1) throw ApiError.notFound('Item not in cart');
  const [item] = cart.items.splice(idx, 1);
  cart.savedForLater.push(item);
  await cart.save();
  res.json({ success: true, message: 'Saved for later' });
});

export const moveToCart = asyncHandler(async (req, res) => {
  const { userId, guestId } = identity(req);
  const { productId, variantSku } = req.body;
  const cart = await cartService.getOrCreateCart(userId, guestId);
  const idx = cart.savedForLater.findIndex((i) => String(i.product) === productId && i.variantSku === variantSku);
  if (idx === -1) throw ApiError.notFound('Item not in saved list');
  const [item] = cart.savedForLater.splice(idx, 1);
  cart.items.push(item);
  await cart.save();
  res.json({ success: true, message: 'Moved to cart' });
});

export const mergeCart = asyncHandler(async (req, res) => {
  const guestId = req.body.guestId as string;
  if (guestId && req.user) await cartService.mergeGuestCart(String(req.user._id), guestId);
  res.json({ success: true, message: 'Cart merged' });
});

export const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user!._id }).populate({
    path: 'products', match: { deletedAt: null }, select: 'name slug images basePrice mrp ratingAvg stock',
  });
  res.json({ success: true, data: { products: wishlist?.products ?? [] } });
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  let wishlist = await Wishlist.findOne({ user: req.user!._id });
  if (!wishlist) wishlist = await Wishlist.create({ user: req.user!._id, products: [] });
  const idx = wishlist.products.findIndex((p) => String(p) === productId);
  if (idx >= 0) wishlist.products.splice(idx, 1);
  else wishlist.products.push(productId);
  await wishlist.save();
  res.json({ success: true, data: { inWishlist: idx < 0 } });
});
