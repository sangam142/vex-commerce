import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { Product } from '../models/Product';
import { SellerStore } from '../models/SellerStore';
import { Review } from '../models/Review';
import * as productService from '../services/product.service';
import { audit } from '../services/audit.service';
import { getPagination, buildMeta } from '../utils/pagination';

export const list = asyncHandler(async (req, res) => {
  const result = await productService.searchProducts(req.query as productService.ProductQuery);
  res.json({ success: true, data: result });
});

export const featured = asyncHandler(async (_req, res) => {
  const items = await productService.getFeaturedProducts();
  res.json({ success: true, data: { items } });
});

export const suggestions = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json({ success: true, data: { suggestions: [] } });
  const items = await productService.getSuggestions(q);
  res.json({ success: true, data: { suggestions: items } });
});

export const getBySlug = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug, deletedAt: null })
    .populate('brand', 'name slug').populate('category', 'name slug').populate('store', 'name slug rating');
  if (!product) throw ApiError.notFound('Product not found');
  res.json({ success: true, data: { product } });
});

async function requireOwnStore(userId: string) {
  const store = await SellerStore.findOne({ owner: userId });
  if (!store) throw ApiError.forbidden('Create your seller store first');
  return store;
}

export const create = asyncHandler(async (req, res) => {
  const store = await requireOwnStore(String(req.user!._id));
  const body = req.body;
  const slug = await productService.uniqueSlug(body.name);
  const variants = (body.variants as { attributes: { name: string; value: string }[]; price: number; mrp: number; stock: number }[])
    .map((v) => ({ ...v, sku: productService.newSku(), reservedStock: 0 }));
  const totalVariantStock = variants.reduce((sum, v) => sum + v.stock, 0);
  const product = await Product.create({
    ...body,
    slug,
    sku: productService.newSku('MAIN'),
    variants,
    stock: variants.length ? totalVariantStock : body.stock,
    store: store._id,
  });
  await productService.invalidateProductCaches();
  audit({ actor: String(req.user!._id), action: 'product.create', entity: 'Product', entityId: String(product._id) });
  res.status(201).json({ success: true, data: { product } });
});

export const update = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product || product.deletedAt) throw ApiError.notFound('Product not found');
  if (req.user!.role !== 'admin') {
    const store = await requireOwnStore(String(req.user!._id));
    if (String(product.store) !== String(store._id)) throw ApiError.forbidden('Not your product');
  }
  Object.assign(product, req.body);
  await product.save(); // optimistic concurrency via __v
  await productService.invalidateProductCaches();
  audit({ actor: String(req.user!._id), action: 'product.update', entity: 'Product', entityId: String(product._id) });
  res.json({ success: true, data: { product } });
});

export const softDelete = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product || product.deletedAt) throw ApiError.notFound('Product not found');
  if (req.user!.role !== 'admin') {
    const store = await requireOwnStore(String(req.user!._id));
    if (String(product.store) !== String(store._id)) throw ApiError.forbidden('Not your product');
  }
  product.deletedAt = new Date();
  product.isActive = false;
  await product.save();
  await productService.invalidateProductCaches();
  audit({ actor: String(req.user!._id), action: 'product.delete', entity: 'Product', entityId: String(product._id) });
  res.json({ success: true, message: 'Product removed' });
});

export const listReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query as { page?: string; limit?: string }, 10);
  const filter = { product: req.params.id, isApproved: true };
  const [items, total] = await Promise.all([
    Review.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('user', 'name avatar'),
    Review.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items, meta: buildMeta(total, page, limit) } });
});
