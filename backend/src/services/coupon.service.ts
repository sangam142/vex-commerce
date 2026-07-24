import { Coupon, ICoupon } from '../models/Coupon';
import { ApiError } from '../utils/ApiError';

/** Pure discount computation — unit tested in isolation. */
export function computeDiscount(
  coupon: Pick<ICoupon, 'type' | 'value' | 'minCartValue' | 'maxDiscount'>,
  subtotal: number
): number {
  if (subtotal < coupon.minCartValue) return 0;
  let discount = coupon.type === 'flat' ? coupon.value : (subtotal * coupon.value) / 100;
  if (coupon.maxDiscount != null) discount = Math.min(discount, coupon.maxDiscount);
  return Math.min(Math.round(discount * 100) / 100, subtotal);
}

export async function validateCoupon(code: string, subtotal: number, userId?: string) {
  const coupon = await Coupon.findOne({ code: code.toUpperCase(), isActive: true });
  if (!coupon) throw ApiError.notFound('Coupon not found or inactive');
  if (coupon.expiresAt < new Date()) throw ApiError.badRequest('Coupon has expired');
  if (coupon.usedCount >= coupon.usageLimit) throw ApiError.badRequest('Coupon usage limit reached');
  if (subtotal < coupon.minCartValue) {
    throw ApiError.badRequest(`Minimum cart value for this coupon is ${coupon.minCartValue}`);
  }
  if (userId) {
    const usage = coupon.usedBy.find((u) => String(u.user) === userId);
    if (usage && usage.count >= coupon.perUserLimit) throw ApiError.badRequest('You have already used this coupon the maximum number of times');
  }
  const discount = computeDiscount(coupon, subtotal);
  return { coupon, discount };
}

export async function consumeCoupon(code: string, userId: string): Promise<void> {
  const coupon = await Coupon.findOne({ code: code.toUpperCase() });
  if (!coupon) return;
  const usage = coupon.usedBy.find((u) => String(u.user) === userId);
  if (usage) usage.count += 1;
  else coupon.usedBy.push({ user: userId as never, count: 1 });
  coupon.usedCount += 1;
  await coupon.save();
}
