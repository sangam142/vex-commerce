import { FilterQuery, Types } from 'mongoose';
import { Product, IProduct } from '../models/Product';
import { Brand } from '../models/Brand';
import { Category } from '../models/Category';
import { cacheGet, cacheSet, cacheDel } from '../cache';
import { getPagination, buildMeta } from '../utils/pagination';
import { slugify } from '../utils/slugify';
import { uuid } from '../utils/crypto';

export interface ProductQuery {
  q?: string; category?: string; brand?: string; store?: string;
  minPrice?: string; maxPrice?: string; minRating?: string; inStock?: string;
  sort?: string; page?: string; limit?: string;
}

const SORTS: Record<string, Record<string, 1 | -1>> = {
  price_asc: { basePrice: 1 },
  price_desc: { basePrice: -1 },
  newest: { createdAt: -1 },
  best_selling: { soldCount: -1 },
  rating: { ratingAvg: -1 },
  trending: { soldCount: -1, createdAt: -1 },
};

export async function searchProducts(query: ProductQuery) {
  const { page, limit, skip } = getPagination(query);
  const filter: FilterQuery<IProduct> = { isActive: true, deletedAt: null };

  if (query.q) filter.$text = { $search: query.q };
  if (query.category) {
    const cat = await Category.findOne({ slug: query.category });
    if (cat) {
      const children = await Category.find({ parent: cat._id }).select('_id');
      filter.category = { $in: [cat._id, ...children.map((c) => c._id)] };
    }
  }
  if (query.brand) {
    const brand = await Brand.findOne({ slug: query.brand });
    if (brand) filter.brand = brand._id;
  }
  if (query.store && Types.ObjectId.isValid(query.store)) filter.store = query.store;
  if (query.minPrice || query.maxPrice) {
    filter.basePrice = {};
    if (query.minPrice) filter.basePrice.$gte = Number(query.minPrice);
    if (query.maxPrice) filter.basePrice.$lte = Number(query.maxPrice);
  }
  if (query.minRating) filter.ratingAvg = { $gte: Number(query.minRating) };
  if (query.inStock === 'true') filter.stock = { $gt: 0 };

  const sort = SORTS[query.sort || 'newest'] || SORTS.newest;
  const [items, total] = await Promise.all([
    Product.find(filter).sort(sort).skip(skip).limit(limit)
      .populate('brand', 'name slug').populate('category', 'name slug').populate('store', 'name slug'),
    Product.countDocuments(filter),
  ]);
  return { items, meta: buildMeta(total, page, limit) };
}

export async function getSuggestions(prefix: string): Promise<string[]> {
  const key = `suggest:${prefix.toLowerCase()}`;
  const cached = await cacheGet<string[]>(key);
  if (cached) return cached;
  const products = await Product.find({ name: { $regex: `^${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, $options: 'i' }, isActive: true })
    .select('name').limit(8).sort({ soldCount: -1 });
  const names = [...new Set(products.map((p) => p.name))];
  await cacheSet(key, names, 300);
  return names;
}

export async function getFeaturedProducts() {
  const key = 'products:featured';
  const cached = await cacheGet<unknown>(key);
  if (cached) return cached;
  const items = await Product.find({ isActive: true, deletedAt: null })
    .sort({ soldCount: -1 }).limit(8).populate('brand', 'name slug').populate('store', 'name slug');
  await cacheSet(key, items, 120);
  return items;
}

export async function invalidateProductCaches(): Promise<void> {
  await cacheDel('products:*');
  await cacheDel('suggest:*');
}

export async function uniqueSlug(name: string): Promise<string> {
  const base = slugify(name);
  let slug = base;
  let n = 1;
  while (await Product.exists({ slug })) slug = `${base}-${++n}`;
  return slug;
}

export function newSku(prefix = 'VEX'): string {
  return `${prefix}-${uuid().slice(0, 8).toUpperCase()}`;
}
