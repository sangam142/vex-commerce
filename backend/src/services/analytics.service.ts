import { Types, PipelineStage } from 'mongoose';
import { Order } from '../models/Order';
import { User } from '../models/User';
import { cacheGet, cacheSet } from '../cache';

const PAID = { paymentStatus: { $in: ['paid', 'partially_refunded'] } };

function storeMatch(storeId?: string): PipelineStage[] {
  if (!storeId) return [];
  return [
    { $match: { 'items.store': new Types.ObjectId(storeId) } },
  ];
}

export async function revenueByDay(days = 30, storeId?: string) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const pipeline: PipelineStage[] = [
    { $match: { createdAt: { $gte: since }, ...PAID } },
    ...storeMatch(storeId),
    { $unwind: '$items' },
    ...(storeId ? [{ $match: { 'items.store': new Types.ObjectId(storeId) } } as PipelineStage] : []),
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
        orders: { $addToSet: '$_id' },
      },
    },
    { $project: { date: '$_id', revenue: { $round: ['$revenue', 2] }, orders: { $size: '$orders' }, _id: 0 } },
    { $sort: { date: 1 } },
  ];
  return Order.aggregate(pipeline);
}

export async function topProducts(limit = 5, storeId?: string) {
  const pipeline: PipelineStage[] = [
    { $match: { ...PAID } },
    { $unwind: '$items' },
    ...(storeId ? [{ $match: { 'items.store': new Types.ObjectId(storeId) } } as PipelineStage] : []),
    {
      $group: {
        _id: '$items.product',
        name: { $first: '$items.name' },
        image: { $first: '$items.image' },
        unitsSold: { $sum: '$items.quantity' },
        revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
      },
    },
    { $sort: { revenue: -1 } },
    { $limit: limit },
    { $project: { name: 1, image: 1, unitsSold: 1, revenue: { $round: ['$revenue', 2] } } },
  ];
  return Order.aggregate(pipeline);
}

export async function topSellers(limit = 5) {
  return Order.aggregate([
    { $match: { ...PAID } },
    { $unwind: '$items' },
    { $group: { _id: '$items.store', revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }, units: { $sum: '$items.quantity' } } },
    { $sort: { revenue: -1 } },
    { $limit: limit },
    { $lookup: { from: 'sellerstores', localField: '_id', foreignField: '_id', as: 'store' } },
    { $unwind: '$store' },
    { $project: { name: '$store.name', revenue: { $round: ['$revenue', 2] }, units: 1 } },
  ]);
}

export async function platformSummary() {
  const cached = await cacheGet<Record<string, unknown>>('analytics:summary');
  if (cached) return cached;
  const [orderStats] = await Order.aggregate([
    { $group: { _id: null, totalOrders: { $sum: 1 }, revenue: { $sum: { $cond: [{ $in: ['$paymentStatus', ['paid', 'partially_refunded']] }, '$total', 0] } }, refunded: { $sum: '$refundedAmount' } } },
  ]);
  const [customers, sellers] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'seller' }),
  ]);
  const summary = {
    totalOrders: orderStats?.totalOrders ?? 0,
    revenue: Math.round((orderStats?.revenue ?? 0) * 100) / 100,
    refunded: Math.round((orderStats?.refunded ?? 0) * 100) / 100,
    customers, sellers,
  };
  await cacheSet('analytics:summary', summary, 60);
  return summary;
}

export async function customerGrowth(days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return User.aggregate([
    { $match: { createdAt: { $gte: since }, role: 'customer' } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
    { $project: { date: '$_id', count: 1, _id: 0 } },
    { $sort: { date: 1 } },
  ]);
}

export async function sellerSummary(storeId: string) {
  const sid = new Types.ObjectId(storeId);
  const [stats] = await Order.aggregate([
    { $match: { ...PAID } },
    { $unwind: '$items' },
    { $match: { 'items.store': sid } },
    { $group: { _id: null, revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }, units: { $sum: '$items.quantity' }, orders: { $addToSet: '$_id' } } },
  ]);
  return {
    revenue: Math.round((stats?.revenue ?? 0) * 100) / 100,
    unitsSold: stats?.units ?? 0,
    orders: stats?.orders?.length ?? 0,
  };
}
