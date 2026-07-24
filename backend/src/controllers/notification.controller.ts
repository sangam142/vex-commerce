import { asyncHandler } from '../utils/asyncHandler';
import { Notification } from '../models/Notification';

export const list = asyncHandler(async (req, res) => {
  const items = await Notification.find({ user: req.user!._id }).sort({ createdAt: -1 }).limit(30);
  const unread = await Notification.countDocuments({ user: req.user!._id, isRead: false });
  res.json({ success: true, data: { items, unread } });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user!._id, isRead: false }, { isRead: true });
  res.json({ success: true, message: 'All notifications marked as read' });
});

export const markRead = asyncHandler(async (req, res) => {
  await Notification.updateOne({ _id: req.params.id, user: req.user!._id }, { isRead: true });
  res.json({ success: true });
});
