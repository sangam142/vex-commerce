import { Notification } from '../models/Notification';
import { emitToUser, emitToStore } from '../sockets';
import { enqueue } from '../jobs/queues';
import { User } from '../models/User';

export async function notifyUser(
  userId: string,
  type: string,
  title: string,
  body: string,
  link?: string,
  options: { email?: boolean } = {}
): Promise<void> {
  const notification = await Notification.create({ user: userId, type, title, body, link });
  emitToUser(userId, 'notification', {
    _id: notification._id, type, title, body, link, isRead: false, createdAt: notification.createdAt,
  });
  if (options.email) {
    const user = await User.findById(userId);
    if (user) await enqueue('email', { to: user.email, subject: title, html: `<p>${body}</p>` });
  }
}

export async function notifyStore(storeId: string, ownerId: string, type: string, title: string, body: string, link?: string): Promise<void> {
  await Notification.create({ user: ownerId, type, title, body, link });
  emitToStore(storeId, 'notification', { type, title, body, link, createdAt: new Date() });
  emitToUser(ownerId, 'notification', { type, title, body, link, createdAt: new Date() });
}
