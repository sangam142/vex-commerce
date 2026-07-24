import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { User } from '../models/User';
import { AuditLog } from '../models/AuditLog';
import { SellerStore } from '../models/SellerStore';
import * as analytics from '../services/analytics.service';
import { getPagination, buildMeta } from '../utils/pagination';
import { ROLES } from '../types/rbac';
import { audit } from '../services/audit.service';

export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query as { page?: string; limit?: string }, 15);
  const filter: Record<string, unknown> = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.q) filter.$or = [
    { name: { $regex: String(req.query.q), $options: 'i' } },
    { email: { $regex: String(req.query.q), $options: 'i' } },
  ];
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items, meta: buildMeta(total, page, limit) } });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const role = req.body.role;
  if (!ROLES.includes(role)) throw ApiError.badRequest('Unknown role');
  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
  if (!user) throw ApiError.notFound('User not found');
  audit({ actor: String(req.user!._id), action: 'user.role', entity: 'User', entityId: req.params.id, meta: { role } });
  res.json({ success: true, data: { user } });
});

export const toggleUserActive = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  user.isActive = !user.isActive;
  await user.save();
  audit({ actor: String(req.user!._id), action: user.isActive ? 'user.activate' : 'user.deactivate', entity: 'User', entityId: req.params.id });
  res.json({ success: true, data: { user } });
});

export const listStores = asyncHandler(async (_req, res) => {
  const items = await SellerStore.find().populate('owner', 'name email').sort({ createdAt: -1 });
  res.json({ success: true, data: { items } });
});

export const dashboard = asyncHandler(async (_req, res) => {
  const [summary, revenue, top, sellers, growth] = await Promise.all([
    analytics.platformSummary(),
    analytics.revenueByDay(30),
    analytics.topProducts(5),
    analytics.topSellers(5),
    analytics.customerGrowth(30),
  ]);
  res.json({ success: true, data: { summary, revenueByDay: revenue, topProducts: top, topSellers: sellers, customerGrowth: growth } });
});

export const auditLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query as { page?: string; limit?: string }, 25);
  const [items, total] = await Promise.all([
    AuditLog.find().sort({ createdAt: -1 }).skip(skip).limit(limit).populate('actor', 'name email role'),
    AuditLog.countDocuments(),
  ]);
  res.json({ success: true, data: { items, meta: buildMeta(total, page, limit) } });
});
