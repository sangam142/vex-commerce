import { Router } from 'express';
import * as review from '../../controllers/review.controller';
import { requireAuth } from '../../middlewares/auth';
import { requirePermission } from '../../middlewares/rbac';

const router = Router();

router.post('/:reviewId/helpful', requireAuth, review.voteHelpful);
router.post('/:reviewId/report', requireAuth, review.report);
router.get('/reported', requireAuth, requirePermission('review:moderate'), review.reported);
router.patch('/:reviewId/moderate', requireAuth, requirePermission('review:moderate'), review.moderate);

export default router;
