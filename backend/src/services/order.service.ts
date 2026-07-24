import { Types } from 'mongoose';
import { Order, IOrderItem, OrderStatus } from '../models/Order';
import { Product } from '../models/Product';
import { InventoryTransaction } from '../models/InventoryTransaction';
import { Cart } from '../models/Cart';
import { ApiError } from '../utils/ApiError';
import { priceCart, PricedCartItem } from './cart.service';
import { validateCoupon, consumeCoupon } from './coupon.service';
import { bus } from '../events/bus';
import { UserDoc } from '../models/User';

const TAX_RATE = 0.18;
const FREE_SHIPPING_ABOVE = 999;
const SHIPPING_FEE = 49;

function orderNumber(): string {
  return `VEX-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
}

/**
 * Optimistic, lock-free stock deduction: the filter guarantees stock >= qty
 * at write time, so concurrent checkouts can never oversell.
 * Returns the list of successful deductions so failures can be rolled back.
 */
async function deductStock(items: PricedCartItem[]): Promise<PricedCartItem[]> {
  const done: PricedCartItem[] = [];
  for (const item of items) {
    let ok = false;
    if (item.variantSku) {
      const res = await Product.updateOne(
        { _id: item.product, variants: { $elemMatch: { sku: item.variantSku, stock: { $gte: item.quantity } } } },
        { $inc: { 'variants.$.stock': -item.quantity, soldCount: item.quantity } }
      );
      ok = res.modifiedCount === 1;
    } else {
      const res = await Product.updateOne(
        { _id: item.product, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity, soldCount: item.quantity } }
      );
      ok = res.modifiedCount === 1;
    }
    if (!ok) {
      await restoreStock(done); // roll back what we already took
      throw ApiError.conflict(`"${item.name}" just went out of stock. Update your cart and try again.`);
    }
    done.push(item);
  }
  return done;
}

async function restoreStock(items: { product: string; variantSku?: string; quantity: number }[]): Promise<void> {
  for (const item of items) {
    if (item.variantSku) {
      await Product.updateOne(
        { _id: item.product, 'variants.sku': item.variantSku },
        { $inc: { 'variants.$.stock': item.quantity, soldCount: -item.quantity } }
      );
    } else {
      await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity, soldCount: -item.quantity } });
    }
  }
}

async function recordInventory(items: PricedCartItem[], reason: 'order' | 'cancel', ref: string): Promise<void> {
  const sign = reason === 'order' ? -1 : 1;
  await InventoryTransaction.insertMany(
    items.map((i) => ({ product: i.product, store: i.store, variantSku: i.variantSku, change: sign * i.quantity, reason, ref }))
  );
}

async function checkLowStock(items: PricedCartItem[]): Promise<void> {
  for (const item of items) {
    const product = await Product.findById(item.product);
    if (!product) continue;
    const stock = item.variantSku
      ? product.variants.find((v) => v.sku === item.variantSku)?.stock ?? 0
      : product.stock;
    if (stock <= product.lowStockThreshold) {
      bus.emitEvent('stock.low', {
        productId: String(product._id), productName: product.name, storeId: String(product.store), stock,
      });
    }
  }
}

export interface CheckoutInput {
  shippingAddress: Record<string, string>;
  paymentMethod: 'cod' | 'mock' | 'stripe';
  couponCode?: string;
}

export async function checkout(user: UserDoc, input: CheckoutInput) {
  const cart = await Cart.findOne({ user: user._id });
  if (!cart || cart.items.length === 0) throw ApiError.badRequest('Your cart is empty');

  const { items, subtotal } = await priceCart(cart.items);
  if (items.length === 0) throw ApiError.badRequest('None of your cart items are available anymore');

  let discount = 0;
  let couponCode: string | undefined;
  if (input.couponCode) {
    const result = await validateCoupon(input.couponCode, subtotal, String(user._id));
    discount = result.discount;
    couponCode = result.coupon.code;
  }

  const taxable = Math.max(0, subtotal - discount);
  const tax = Math.round(taxable * TAX_RATE * 100) / 100;
  const shippingFee = taxable >= FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;
  const total = Math.round((taxable + tax + shippingFee) * 100) / 100;

  const deducted = await deductStock(items);

  const orderItems: IOrderItem[] = items.map((i) => ({
    product: new Types.ObjectId(i.product),
    store: new Types.ObjectId(i.store),
    name: i.name,
    image: i.image,
    variantSku: i.variantSku,
    variantLabel: i.variantLabel,
    price: i.price,
    quantity: i.quantity,
  }));

  const initialStatus: OrderStatus = input.paymentMethod === 'cod' ? 'confirmed' : 'pending';
  const order = await Order.create({
    orderNumber: orderNumber(),
    user: user._id,
    items: orderItems,
    shippingAddress: input.shippingAddress,
    subtotal, discount, couponCode, tax, shippingFee, total,
    paymentMethod: input.paymentMethod,
    paymentStatus: 'pending',
    status: initialStatus,
    statusHistory: [{ status: initialStatus, at: new Date() }],
  });

  await recordInventory(deducted, 'order', order.orderNumber);
  if (couponCode) await consumeCoupon(couponCode, String(user._id));

  cart.items.splice(0, cart.items.length);
  await cart.save();

  bus.emitEvent('order.created', {
    orderId: String(order._id),
    orderNumber: order.orderNumber,
    userId: String(user._id),
    storeIds: [...new Set(items.map((i) => i.store))],
    total,
    status: order.status,
  });
  void checkLowStock(items);

  return order;
}

const FLOW: OrderStatus[] = ['pending', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered'];

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  if (to === 'cancelled') return ['pending', 'confirmed', 'packed'].includes(from);
  if (to === 'returned') return from === 'delivered';
  if (to === 'refunded') return ['cancelled', 'returned'].includes(from);
  const fromIdx = FLOW.indexOf(from);
  const toIdx = FLOW.indexOf(to);
  return fromIdx !== -1 && toIdx === fromIdx + 1;
}

export async function updateOrderStatus(orderId: string, to: OrderStatus, note?: string) {
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');
  if (!canTransition(order.status, to)) {
    throw ApiError.badRequest(`Cannot move order from "${order.status}" to "${to}"`);
  }
  order.status = to;
  order.statusHistory.push({ status: to, at: new Date(), note });
  if (to === 'delivered') {
    order.deliveredAt = new Date();
    if (order.paymentMethod === 'cod') order.paymentStatus = 'paid';
  }
  if (to === 'cancelled') {
    await restoreStock(order.items.map((i) => ({ product: String(i.product), variantSku: i.variantSku, quantity: i.quantity })));
  }
  await order.save();
  bus.emitEvent('order.status_changed', {
    orderId: String(order._id),
    orderNumber: order.orderNumber,
    userId: String(order.user),
    storeIds: [...new Set(order.items.map((i) => String(i.store)))],
    status: to,
  });
  return order;
}
