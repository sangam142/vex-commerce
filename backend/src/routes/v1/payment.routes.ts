import { Router } from 'express';
import * as payment from '../../controllers/payment.controller';
import { requireAuth } from '../../middlewares/auth';

const router = Router();

router.post('/intent', requireAuth, payment.createIntent);
router.post('/mock/confirm', requireAuth, payment.confirmMock);

export default router;
