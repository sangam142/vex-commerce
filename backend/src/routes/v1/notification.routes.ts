import { Router } from 'express';
import * as notification from '../../controllers/notification.controller';
import { requireAuth } from '../../middlewares/auth';

const router = Router();

router.use(requireAuth);
router.get('/', notification.list);
router.post('/read-all', notification.markAllRead);
router.post('/:id/read', notification.markRead);

export default router;
