import { Router } from 'express';
import * as coupon from '../../controllers/coupon.controller';
import { validate } from '../../middlewares/validate';
import { requireAuth, optionalAuth } from '../../middlewares/auth';
import { requirePermission } from '../../middlewares/rbac';
import { couponSchema } from '../../validators/schemas';

const router = Router();

router.post('/validate', optionalAuth, coupon.validate);
router.get('/', requireAuth, requirePermission('coupon:manage'), coupon.list);
router.post('/', requireAuth, requirePermission('coupon:manage'), validate(couponSchema), coupon.create);
router.delete('/:id', requireAuth, requirePermission('coupon:manage'), coupon.remove);

export default router;
