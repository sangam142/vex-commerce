import { Router } from 'express';
import * as product from '../../controllers/product.controller';
import * as review from '../../controllers/review.controller';
import { validate } from '../../middlewares/validate';
import { requireAuth } from '../../middlewares/auth';
import { requirePermission } from '../../middlewares/rbac';
import { productCreateSchema, productUpdateSchema, reviewSchema } from '../../validators/schemas';

const router = Router();

router.get('/', product.list);
router.get('/featured', product.featured);
router.get('/suggestions', product.suggestions);
router.get('/slug/:slug', product.getBySlug);
router.get('/:id/reviews', product.listReviews);

router.post('/', requireAuth, requirePermission('product:create'), validate(productCreateSchema), product.create);
router.patch('/:id', requireAuth, requirePermission('product:create'), validate(productUpdateSchema), product.update);
router.delete('/:id', requireAuth, requirePermission('product:delete'), product.softDelete);

router.post('/:id/reviews', requireAuth, validate(reviewSchema), review.create);

export default router;
