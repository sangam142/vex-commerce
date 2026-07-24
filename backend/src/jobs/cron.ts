import { Cart } from '../models/Cart';
import { Coupon } from '../models/Coupon';
import { logger } from '../config/logger';

/** Lightweight scheduled maintenance without an external scheduler. */
export function startCron(): void {
  const hour = 60 * 60 * 1000;
  setInterval(async () => {
    try {
      const cutoff = new Date(Date.now() - 30 * 24 * hour);
      const { deletedCount } = await Cart.deleteMany({ user: null, updatedAt: { $lt: cutoff } });
      if (deletedCount) logger.info(`cron: removed ${deletedCount} expired guest carts`);
      const { modifiedCount } = await Coupon.updateMany(
        { expiresAt: { $lt: new Date() }, isActive: true },
        { $set: { isActive: false } }
      );
      if (modifiedCount) logger.info(`cron: deactivated ${modifiedCount} expired coupons`);
    } catch (e) {
      logger.error(`cron failed: ${(e as Error).message}`);
    }
  }, 6 * hour).unref();
}
