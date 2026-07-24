import Stripe from 'stripe';
import { Payment } from '../models/Payment';
import { Order } from '../models/Order';
import { ApiError } from '../utils/ApiError';
import { env } from '../config/env';
import { uuid, randomToken } from '../utils/crypto';
import { bus } from '../events/bus';
import { updateOrderStatus } from './order.service';

const stripe = env.stripe.secretKey ? new Stripe(env.stripe.secretKey) : null;

/**
 * Idempotent payment-intent creation: an existing non-failed payment for
 * the same order is returned untouched instead of creating a duplicate.
 */
export async function createPaymentIntent(orderId: string, userId: string) {
  const order = await Order.findById(orderId);
  if (!order || String(order.user) !== userId) throw ApiError.notFound('Order not found');
  if (order.paymentStatus === 'paid') throw ApiError.badRequest('Order is already paid');

  const existing = await Payment.findOne({ order: order._id, status: { $in: ['created', 'succeeded'] } });
  if (existing) return { payment: existing, clientRef: existing.providerRef };

  if (order.paymentMethod === 'stripe' && stripe) {
    const intent = await stripe.paymentIntents.create(
      { amount: Math.round(order.total * 100), currency: env.currency.toLowerCase(), metadata: { orderId: String(order._id) } },
      { idempotencyKey: `order-${order._id}` }
    );
    const payment = await Payment.create({
      order: order._id, user: userId, provider: 'stripe', amount: order.total,
      currency: env.currency, providerRef: intent.id, idempotencyKey: `order-${order._id}`,
    });
    return { payment, clientSecret: intent.client_secret };
  }

  // Mock provider — behaves like a real gateway for local development.
  const ref = `mockpay_${randomToken(8)}`;
  const payment = await Payment.create({
    order: order._id, user: userId, provider: order.paymentMethod === 'cod' ? 'cod' : 'mock',
    amount: order.total, currency: env.currency, providerRef: ref, idempotencyKey: uuid(),
  });
  return { payment, clientRef: ref };
}

async function markPaid(orderId: string): Promise<void> {
  const order = await Order.findById(orderId);
  if (!order || order.paymentStatus === 'paid') return;
  order.paymentStatus = 'paid';
  if (order.status === 'pending') {
    order.status = 'confirmed';
    order.statusHistory.push({ status: 'confirmed', at: new Date(), note: 'Payment received' });
  }
  await order.save();
  bus.emitEvent('payment.succeeded', {
    orderId: String(order._id), orderNumber: order.orderNumber,
    userId: String(order.user), storeIds: [...new Set(order.items.map((i) => String(i.store)))], total: order.total,
  });
}

/** Simulated webhook for the mock provider (with retry support). */
export async function confirmMockPayment(paymentId: string, userId: string, outcome: 'success' | 'failure') {
  const payment = await Payment.findById(paymentId);
  if (!payment || String(payment.user) !== userId) throw ApiError.notFound('Payment not found');
  if (payment.status === 'succeeded') return payment; // idempotent
  payment.attempts += 1;
  if (outcome === 'failure') {
    payment.status = payment.attempts >= 3 ? 'failed' : 'created';
    await payment.save();
    throw ApiError.badRequest(`Payment attempt failed (${payment.attempts}/3). You can retry.`);
  }
  payment.status = 'succeeded';
  await payment.save();
  await markPaid(String(payment.order));
  return payment;
}

export async function handleStripeWebhook(rawBody: Buffer, signature: string): Promise<void> {
  if (!stripe || !env.stripe.webhookSecret) throw ApiError.badRequest('Stripe is not configured');
  const event = stripe.webhooks.constructEvent(rawBody, signature, env.stripe.webhookSecret);
  if (event.type === 'payment_intent.succeeded') {
    const intent = event.data.object as Stripe.PaymentIntent;
    const orderId = intent.metadata?.orderId;
    if (orderId) {
      await Payment.updateOne({ providerRef: intent.id }, { status: 'succeeded' });
      await markPaid(orderId);
    }
  }
}

export async function refundOrder(orderId: string, amount?: number, reason?: string) {
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');
  if (order.paymentStatus !== 'paid' && order.paymentStatus !== 'partially_refunded') {
    throw ApiError.badRequest('Only paid orders can be refunded');
  }
  const refundable = order.total - order.refundedAmount;
  const refundAmount = amount ?? refundable;
  if (refundAmount <= 0 || refundAmount > refundable) throw ApiError.badRequest(`Refund must be between 0 and ${refundable}`);

  const payment = await Payment.findOne({ order: order._id, status: { $in: ['succeeded', 'partially_refunded'] } });
  if (payment) {
    if (payment.provider === 'stripe' && stripe && payment.providerRef) {
      await stripe.refunds.create({ payment_intent: payment.providerRef, amount: Math.round(refundAmount * 100) });
    }
    payment.refunds.push({ amount: refundAmount, at: new Date(), reason });
    payment.status = refundAmount >= refundable ? 'refunded' : 'partially_refunded';
    await payment.save();
  }

  order.refundedAmount += refundAmount;
  order.paymentStatus = order.refundedAmount >= order.total ? 'refunded' : 'partially_refunded';
  if (order.refundedAmount >= order.total && ['cancelled', 'returned'].includes(order.status)) {
    order.status = 'refunded';
    order.statusHistory.push({ status: 'refunded', at: new Date(), note: reason });
  }
  await order.save();
  bus.emitEvent('payment.refunded', {
    orderId: String(order._id), orderNumber: order.orderNumber, userId: String(order.user),
    storeIds: [...new Set(order.items.map((i) => String(i.store)))], amount: refundAmount,
  });
  return order;
}
