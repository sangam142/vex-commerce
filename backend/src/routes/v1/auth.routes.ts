import { Router } from 'express';
import * as auth from '../../controllers/auth.controller';
import { validate } from '../../middlewares/validate';
import { requireAuth } from '../../middlewares/auth';
import { authLimiter, otpLimiter } from '../../middlewares/rateLimiter';
import { registerSchema, loginSchema, twoFactorSchema, forgotPasswordSchema, resetPasswordSchema } from '../../validators/schemas';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), auth.register);
router.get('/verify-email', auth.verifyEmail);
router.post('/login', authLimiter, validate(loginSchema.passthrough()), auth.login);
router.post('/2fa/verify', authLimiter, validate(twoFactorSchema), auth.verifyTwoFactor);
router.post('/refresh', auth.refresh);
router.post('/logout', auth.logout);
router.post('/logout-all', requireAuth, auth.logoutAll);
router.get('/me', requireAuth, auth.me);
router.get('/sessions', requireAuth, auth.listSessions);
router.post('/forgot-password', otpLimiter, validate(forgotPasswordSchema), auth.forgotPassword);
router.post('/reset-password', otpLimiter, validate(resetPasswordSchema), auth.resetPassword);
router.post('/2fa/setup', requireAuth, auth.setupTwoFactor);
router.post('/2fa/enable', requireAuth, auth.enableTwoFactor);

// OAuth social login — full-page browser redirects, so no JSON validation here.
router.get('/oauth/providers', auth.oauthProviders);
router.get('/oauth/:provider', authLimiter, auth.oauthStart);
router.get('/oauth/:provider/callback', auth.oauthCallback);

export default router;
