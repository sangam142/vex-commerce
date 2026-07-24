import fs from 'fs';
import path from 'path';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { Order } from '../models/Order';
import { SellerStore } from '../models/SellerStore';
import * as orderService from '../services/order.service';
import { refundOrder } from '../services/payment.service';
import { generateInvoicePdf } from '../utils/invoice';
import { getPagination, buildMeta } from '../utils/pagination';
import { audit } from '../services/audit.service';
import { env } from '../config/env';

export const checkout = asyncHandler(async (req, res) => {
  const order = await orderService.checkout(req.user!, req.body);
  audit({ actor: String(req.user!._id), action: 'order.create', entity: 'Order', entityId: String(order._id), meta: { total: order.total } });
  res.status(201).json({ success: true, data: { order } });
});

export const myOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query as { page?: string; limit?: string }, 10);
  const filter = { user: req.user!._id };
  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items, meta: buildMeta(total, page, limit) } });
});

async function loadOwnOrder(orderId: string, userId: string, role: string) {
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');
  if (role !== 'admin' && role !== 'support' && String(order.user) !== userId) throw ApiError.forbidden();
  return order;
}

export const getOrder = asyncHandler(async (req, res) => {
  const order = await loadOwnOrder(req.params.id, String(req.user!._id), req.user!.role);
  res.json({ success: true, data: { order } });
});

export const trackOrder = asyncHandler(async (req, res) => {
  const order = await loadOwnOrder(req.params.id, String(req.user!._id), req.user!.role);
  res.json({ success: true, data: { orderNumber: order.orderNumber, status: order.status, history: order.statusHistory } });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await loadOwnOrder(req.params.id, String(req.user!._id), req.user!.role);
  const updated = await orderService.updateOrderStatus(String(order._id), 'cancelled', req.body?.reason || 'Cancelled by customer');
  updated.cancelReason = req.body?.reason;
  await updated.save();
  if (updated.paymentStatus === 'paid') await refundOrder(String(updated._id), undefined, 'Order cancelled');
  audit({ actor: String(req.user!._id), action: 'order.cancel', entity: 'Order', entityId: String(updated._id) });
  res.json({ success: true, data: { order: updated } });
});

export const requestReturn = asyncHandler(async (req, res) => {
  const order = await loadOwnOrder(req.params.id, String(req.user!._id), req.user!.role);
  if (order.status !== 'delivered') throw ApiError.badRequest('Only delivered orders can be returned');
  if (order.returnRequest) throw ApiError.conflict('A return request already exists for this order');
  order.returnRequest = { reason: req.body.reason || 'Not specified', requestedAt: new Date(), status: 'requested' };
  await order.save();
  res.json({ success: true, message: 'Return requested. Our team will review it shortly.', data: { order } });
});

export const downloadInvoice = asyncHandler(async (req, res) => {
  const order = await loadOwnOrder(req.params.id, String(req.user!._id), req.user!.role);
  const file = path.resolve(env.uploadDir, 'invoices', `${order.orderNumber}.pdf`);
  const pdf = fs.existsSync(file) ? fs.readFileSync(file) : await generateInvoicePdf(order);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${order.orderNumber}.pdf"`);
  res.send(pdf);
});

// ---- Seller ----
export const storeOrders = asyncHandler(async (req, res) => {
  const store = await SellerStore.findOne({ owner: req.user!._id });
  if (!store) throw ApiError.forbidden('Create your seller store first');
  const { page, limit, skip } = getPagination(req.query as { page?: string; limit?: string }, 10);
  const filter = { 'items.store': store._id };
  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('user', 'name email'),
    Order.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items, meta: buildMeta(total, page, limit) } });
});

export const updateStatus = asyncHandler(async (req, res) => {
  if (req.user!.role !== 'admin' && req.user!.role !== 'delivery') {
    const store = await SellerStore.findOne({ owner: req.user!._id });
    if (!store) throw ApiError.forbidden();
    const order = await Order.findById(req.params.id);
    if (!order || !order.items.some((i) => String(i.store) === String(store._id))) throw ApiError.forbidden('Order does not contain your products');
  }
  const order = await orderService.updateOrderStatus(req.params.id, req.body.status, req.body.note);
  audit({ actor: String(req.user!._id), action: 'order.status', entity: 'Order', entityId: String(order._id), meta: { status: req.body.status } });
  res.json({ success: true, data: { order } });
});

// ---- Admin ----
export const allOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query as { page?: string; limit?: string }, 15);
  const filter: Record<string, unknown> = {};
  if (req.query.status) filter.status = req.query.status;
  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('user', 'name email'),
    Order.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items, meta: buildMeta(total, page, limit) } });
});

export const adminRefund = asyncHandler(async (req, res) => {
  const order = await refundOrder(req.params.id, req.body?.amount, req.body?.reason);
  audit({ actor: String(req.user!._id), action: 'order.refund', entity: 'Order', entityId: String(order._id), meta: { amount: req.body?.amount } });
  res.json({ success: true, data: { order } });
});

export const resolveReturn = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order || !order.returnRequest) throw ApiError.notFound('No return request on this order');
  const decision = req.body.decision as 'approved' | 'rejected';
  order.returnRequest.status = decision;
  if (decision === 'approved') {
    order.status = 'returned';
    order.statusHistory.push({ status: 'returned', at: new Date(), note: 'Return approved' });
  }
  await order.save();
  if (decision === 'approved' && order.paymentStatus === 'paid') {
    await refundOrder(String(order._id), undefined, 'Return approved');
  }
  res.json({ success: true, data: { order } });
});
