import { bus } from './bus';
import { notifyUser, notifyStore } from '../services/notification.service';
import { emitToOrder, emitPublic } from '../sockets';
import { enqueue, registerJob } from '../jobs/queues';
import { sendEmail } from '../utils/sendEmail';
import { SellerStore } from '../models/SellerStore';
import { Order } from '../models/Order';
import { generateInvoicePdf } from '../utils/invoice';
import { env } from '../config/env';
import { logger } from '../config/logger';
import fs from 'fs';
import path from 'path';

/** Wires domain events to notifications, sockets, and background jobs. */
export function registerEventHandlers(): void {
  registerJob('email', async (data) => {
    await sendEmail(String(data.to), String(data.subject), String(data.html));
  });

  registerJob('invoice', async (data) => {
    const order = await Order.findById(String(data.orderId));
    if (!order) return;
    const pdf = await generateInvoicePdf(order);
    const dir = path.resolve(env.uploadDir, 'invoices');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${order.orderNumber}.pdf`), pdf);
    logger.info(`invoice generated for ${order.orderNumber}`);
  });

  bus.onEvent('user.registered', (p) => {
    const link = `${env.clientUrl}/verify-email?token=${p.verifyToken}`;
    void enqueue('email', {
      to: p.email,
      subject: 'Verify your VEX account',
      html: `<p>Hi ${p.name}, welcome to VEX.</p><p><a href="${link}">Click here to verify your email</a></p>`,
    });
  });

  bus.onEvent('order.created', async (p) => {
    await notifyUser(p.userId, 'order', 'Order placed', `Your order ${p.orderNumber} has been placed.`, `/orders/${p.orderId}`, { email: true });
    for (const storeId of p.storeIds) {
      const store = await SellerStore.findById(storeId);
      if (store) await notifyStore(storeId, String(store.owner), 'order', 'New order received', `Order ${p.orderNumber} includes your products.`, '/seller/orders');
    }
    void enqueue('invoice', { orderId: p.orderId });
  });

  bus.onEvent('order.status_changed', async (p) => {
    const label = (p.status || '').replace(/_/g, ' ');
    await notifyUser(p.userId, 'order', 'Order update', `Order ${p.orderNumber} is now ${label}.`, `/orders/${p.orderId}`);
    emitToOrder(p.orderId, 'order:status', { orderId: p.orderId, status: p.status, at: new Date() });
  });

  bus.onEvent('payment.succeeded', async (p) => {
    await notifyUser(p.userId, 'payment', 'Payment successful', `We received your payment for ${p.orderNumber}.`, `/orders/${p.orderId}`, { email: true });
    emitToOrder(p.orderId, 'order:status', { orderId: p.orderId, status: 'confirmed', at: new Date() });
  });

  bus.onEvent('payment.refunded', async (p) => {
    await notifyUser(p.userId, 'refund', 'Refund processed', `A refund of ${env.currency} ${p.amount} was issued for ${p.orderNumber}.`, `/orders/${p.orderId}`, { email: true });
  });

  bus.onEvent('stock.low', async (p) => {
    const store = await SellerStore.findById(p.storeId);
    if (store) {
      await notifyStore(p.storeId, String(store.owner), 'inventory', 'Low stock alert', `"${p.productName}" is down to ${p.stock} units.`, '/seller/products');
    }
    emitPublic('stock:update', { productId: p.productId, stock: p.stock });
  });
}
