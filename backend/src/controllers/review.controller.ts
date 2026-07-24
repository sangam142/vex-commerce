import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { Review } from '../models/Review';
import { Order } from '../models/Order';
import { Product } from '../models/Product';

async function recomputeRating(productId: string): Promise<void> {
  const [stats] = await Review.aggregate([
    { $match: { product: (await Product.findById(productId))?._id, isApproved: true } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Product.findByIdAndUpdate(productId, {
    ratingAvg: Math.round((stats?.avg ?? 0) * 10) / 10,
    ratingCount: stats?.count ?? 0,
  });
}

export const create = asyncHandler(async (req, res) => {
  const productId = req.params.id;
  const delivered = await Order.findOne({ user: req.user!._id, status: 'delivered', 'items.product': productId });
  const review = await Review.create({
    product: productId,
    user: req.user!._id,
    order: delivered?._id,
    isVerifiedPurchase: Boolean(delivered),
    ...req.body,
  });
  await recomputeRating(productId);
  res.status(201).json({ success: true, data: { review } });
});

export const voteHelpful = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.reviewId);
  if (!review) throw ApiError.notFound('Review not found');
  const uid = String(req.user!._id);
  const idx = review.helpfulVotes.findIndex((v) => String(v) === uid);
  if (idx >= 0) review.helpfulVotes.splice(idx, 1);
  else review.helpfulVotes.push(req.user!._id);
  await review.save();
  res.json({ success: true, data: { helpful: review.helpfulVotes.length } });
});

export const report = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndUpdate(req.params.reviewId, { reported: true }, { new: true });
  if (!review) throw ApiError.notFound('Review not found');
  res.json({ success: true, message: 'Review reported for moderation' });
});

export const moderate = asyncHandler(async (req, res) => {
  const approve = Boolean(req.body.approve);
  const review = await Review.findByIdAndUpdate(req.params.reviewId, { isApproved: approve, reported: false }, { new: true });
  if (!review) throw ApiError.notFound('Review not found');
  await recomputeRating(String(review.product));
  res.json({ success: true, data: { review } });
});

export const reported = asyncHandler(async (_req, res) => {
  const items = await Review.find({ reported: true }).populate('user', 'name email').populate('product', 'name slug');
  res.json({ success: true, data: { items } });
});
