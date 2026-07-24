import { canTransition } from '../src/services/order.service';

describe('order status state machine', () => {
  it('follows the happy path in order', () => {
    expect(canTransition('pending', 'confirmed')).toBe(true);
    expect(canTransition('confirmed', 'packed')).toBe(true);
    expect(canTransition('packed', 'shipped')).toBe(true);
    expect(canTransition('shipped', 'out_for_delivery')).toBe(true);
    expect(canTransition('out_for_delivery', 'delivered')).toBe(true);
  });
  it('rejects skipping stages', () => {
    expect(canTransition('pending', 'shipped')).toBe(false);
    expect(canTransition('confirmed', 'delivered')).toBe(false);
  });
  it('allows cancellation only before shipping', () => {
    expect(canTransition('pending', 'cancelled')).toBe(true);
    expect(canTransition('confirmed', 'cancelled')).toBe(true);
    expect(canTransition('packed', 'cancelled')).toBe(true);
    expect(canTransition('shipped', 'cancelled')).toBe(false);
    expect(canTransition('delivered', 'cancelled')).toBe(false);
  });
  it('allows returns only after delivery, refunds only after cancel/return', () => {
    expect(canTransition('delivered', 'returned')).toBe(true);
    expect(canTransition('shipped', 'returned')).toBe(false);
    expect(canTransition('cancelled', 'refunded')).toBe(true);
    expect(canTransition('returned', 'refunded')).toBe(true);
    expect(canTransition('delivered', 'refunded')).toBe(false);
  });
});
