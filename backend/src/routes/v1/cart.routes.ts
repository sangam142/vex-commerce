import { Router } from 'express';
import * as cart from '../../controllers/cart.controller';
import { validate } from '../../middlewares/validate';
import { requireAuth, optionalAuth } from '../../middlewares/auth';
import { cartAddSchema, cartUpdateSchema } from '../../validators/schemas';

const router = Router();

router.get('/', optionalAuth, cart.getCart);
router.post('/items', optionalAuth, validate(cartAddSchema), cart.addItem);
router.patch('/items', optionalAuth, validate(cartUpdateSchema), cart.updateItem);
router.post('/save-for-later', optionalAuth, cart.saveForLater);
router.post('/move-to-cart', optionalAuth, cart.moveToCart);
router.post('/merge', requireAuth, cart.mergeCart);

router.get('/wishlist', requireAuth, cart.getWishlist);
router.post('/wishlist/toggle', requireAuth, cart.toggleWishlist);

export default router;
