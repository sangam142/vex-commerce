import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { Address } from '../models/Address';

export const list = asyncHandler(async (req, res) => {
  const items = await Address.find({ user: req.user!._id }).sort({ isDefault: -1, createdAt: -1 });
  res.json({ success: true, data: { items } });
});

export const create = asyncHandler(async (req, res) => {
  if (req.body.isDefault) await Address.updateMany({ user: req.user!._id }, { isDefault: false });
  const address = await Address.create({ ...req.body, user: req.user!._id });
  res.status(201).json({ success: true, data: { address } });
});

export const update = asyncHandler(async (req, res) => {
  if (req.body.isDefault) await Address.updateMany({ user: req.user!._id }, { isDefault: false });
  const address = await Address.findOneAndUpdate({ _id: req.params.id, user: req.user!._id }, req.body, { new: true });
  if (!address) throw ApiError.notFound('Address not found');
  res.json({ success: true, data: { address } });
});

export const remove = asyncHandler(async (req, res) => {
  const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.user!._id });
  if (!address) throw ApiError.notFound('Address not found');
  res.json({ success: true, message: 'Address removed' });
});
