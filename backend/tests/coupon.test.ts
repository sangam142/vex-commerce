import { computeDiscount } from '../src/services/coupon.service';

describe('computeDiscount', () => {
  it('applies flat discount when min cart value met', () => {
    expect(computeDiscount({ type: 'flat', value: 200, minCartValue: 1000 }, 1500)).toBe(200);
  });
  it('returns 0 below min cart value', () => {
    expect(computeDiscount({ type: 'flat', value: 200, minCartValue: 1000 }, 800)).toBe(0);
  });
  it('applies percentage discount', () => {
    expect(computeDiscount({ type: 'percent', value: 10, minCartValue: 0 }, 2000)).toBe(200);
  });
  it('caps percentage discount at maxDiscount', () => {
    expect(computeDiscount({ type: 'percent', value: 25, minCartValue: 0, maxDiscount: 300 }, 5000)).toBe(300);
  });
  it('never exceeds the subtotal', () => {
    expect(computeDiscount({ type: 'flat', value: 900, minCartValue: 0 }, 500)).toBe(500);
  });
  it('rounds to two decimals', () => {
    expect(computeDiscount({ type: 'percent', value: 7.5, minCartValue: 0 }, 999)).toBe(74.93);
  });
});
