import { Router } from 'express';
import * as order from '../../controllers/order.controller';
import { validate } from '../../middlewares/validate';
import { requireAuth } from '../../middlewares/auth';
import { requireRole, requirePermission } from '../../middlewares/rbac';
import { checkoutSchema, orderStatusSchema } from '../../validators/schemas';

const router = Router();

router.post('/checkout', requireAuth, validate(checkoutSchema), order.checkout);
router.get('/mine', requireAuth, order.myOrders);
router.get('/store', requireAuth, requireRole('seller'), order.storeOrders);
router.get('/all', requireAuth, requireRole('admin', 'support'), order.allOrders);
router.get('/:id', requireAuth, order.getOrder);
router.get('/:id/track', requireAuth, order.trackOrder);
router.get('/:id/invoice', requireAuth, order.downloadInvoice);
router.post('/:id/cancel', requireAuth, order.cancelOrder);
router.post('/:id/return', requireAuth, order.requestReturn);
router.patch('/:id/status', requireAuth, requirePermission('order:fulfil'), validate(orderStatusSchema), order.updateStatus);
router.post('/:id/refund', requireAuth, requirePermission('order:refund'), order.adminRefund);
router.post('/:id/return/resolve', requireAuth, requirePermission('order:refund'), order.resolveReturn);

export default router;
