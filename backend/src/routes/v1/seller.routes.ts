import { Router } from 'express';
import * as seller from '../../controllers/seller.controller';
import { validate } from '../../middlewares/validate';
import { requireAuth } from '../../middlewares/auth';
import { requireRole, requirePermission } from '../../middlewares/rbac';
import { storeSchema } from '../../validators/schemas';

const router = Router();

router.use(requireAuth);
router.post('/store', validate(storeSchema), seller.registerStore);
router.get('/store', requireRole('seller', 'admin'), seller.myStore);
router.get('/products', requireRole('seller', 'admin'), seller.myProducts);
router.post('/restock', requireRole('seller', 'admin'), seller.restock);
router.get('/dashboard', requirePermission('analytics:view'), seller.dashboard);
router.post('/withdraw', requireRole('seller'), seller.withdraw);

export default router;
