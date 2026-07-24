import { Router } from 'express';
import * as address from '../../controllers/address.controller';
import { validate } from '../../middlewares/validate';
import { requireAuth } from '../../middlewares/auth';
import { addressSchema } from '../../validators/schemas';

const router = Router();

router.use(requireAuth);
router.get('/', address.list);
router.post('/', validate(addressSchema), address.create);
router.patch('/:id', validate(addressSchema.partial()), address.update);
router.delete('/:id', address.remove);

export default router;
