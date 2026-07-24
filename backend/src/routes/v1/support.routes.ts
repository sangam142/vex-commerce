import { Router } from 'express';
import * as support from '../../controllers/support.controller';
import { validate } from '../../middlewares/validate';
import { requireAuth } from '../../middlewares/auth';
import { requireRole } from '../../middlewares/rbac';
import { ticketSchema } from '../../validators/schemas';

const router = Router();

router.use(requireAuth);
router.post('/', validate(ticketSchema), support.createTicket);
router.get('/mine', support.myTickets);
router.get('/all', requireRole('admin', 'support'), support.allTickets);
router.post('/:id/reply', support.reply);
router.patch('/:id', requireRole('admin', 'support'), support.updateTicket);

export default router;
