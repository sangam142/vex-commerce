import { Router } from 'express';
import * as category from '../../controllers/category.controller';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/rbac';

const router = Router();

router.get('/', category.listCategories);
router.post('/', requireAuth, requireRole('admin'), category.createCategory);

export default router;
