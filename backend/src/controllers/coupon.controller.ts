import { asyncHandler } from '../utils/asyncHandler';
import { Coupon } from '../models/Coupon';
import { validateCoupon } from '../services/coupon.service';
import { audit } from '../services/audit.service';

export const validate = asyncHandler(async (req, res) => {
  const { code, subtotal } = req.body as { code: string; subtotal: number };
  const { coupon, discount } = await validateCoupon(code, subtotal, req.user ? String(req.user._id) : undefined);
  res.json({ success: true, data: { code: coupon.code, type: coupon.type, value: coupon.value, discount } });
});

export const list = asyncHandler(async (_req, res) => {
  const items = await Coupon.find().sort({ createdAt: -1 });
  res.json({ success: true, data: { items } });
});

export const create = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create(req.body);
  audit({ actor: String(req.user!._id), action: 'coupon.create', entity: 'Coupon', entityId: String(coupon._id) });
  res.status(201).json({ success: true, data: { coupon } });
});

export const remove = asyncHandler(async (req, res) => {
  await Coupon.findByIdAndDelete(req.params.id);
  audit({ actor: String(req.user!._id), action: 'coupon.delete', entity: 'Coupon', entityId: req.params.id });
  res.json({ success: true, message: 'Coupon deleted' });
});
