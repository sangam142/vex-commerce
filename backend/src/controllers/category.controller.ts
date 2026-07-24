import { asyncHandler } from '../utils/asyncHandler';
import { Category } from '../models/Category';
import { Brand } from '../models/Brand';
import { slugify } from '../utils/slugify';
import { cacheGet, cacheSet, cacheDel } from '../cache';

export const listCategories = asyncHandler(async (_req, res) => {
  const cached = await cacheGet<unknown>('categories:all');
  if (cached) return res.json({ success: true, data: { items: cached } });
  const items = await Category.find({ isActive: true }).sort({ name: 1 });
  await cacheSet('categories:all', items, 300);
  res.json({ success: true, data: { items } });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, parent, image } = req.body;
  const category = await Category.create({ name, slug: slugify(name), parent: parent || null, image });
  await cacheDel('categories:*');
  res.status(201).json({ success: true, data: { category } });
});

export const listBrands = asyncHandler(async (_req, res) => {
  const cached = await cacheGet<unknown>('brands:all');
  if (cached) return res.json({ success: true, data: { items: cached } });
  const items = await Brand.find().sort({ name: 1 });
  await cacheSet('brands:all', items, 300);
  res.json({ success: true, data: { items } });
});

export const createBrand = asyncHandler(async (req, res) => {
  const { name, logo } = req.body;
  const brand = await Brand.create({ name, slug: slugify(name), logo });
  await cacheDel('brands:*');
  res.status(201).json({ success: true, data: { brand } });
});
