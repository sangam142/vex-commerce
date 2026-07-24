import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import * as authService from '../services/auth.service';
import * as oauthService from '../services/oauth.service';
import { issueTokens, rotateTokens, clearRefreshCookie, REFRESH_COOKIE } from '../services/token.service';
import { verifyRefreshToken, signOAuthState, verifyOAuthState } from '../utils/jwt';
import { randomToken } from '../utils/crypto';
import { User } from '../models/User';
import { env } from '../config/env';
import { mergeGuestCart } from '../services/cart.service';
import { enqueue } from '../jobs/queues';
import { audit } from '../services/audit.service';
import { logger } from '../config/logger';

const clientMeta = (req: Request) => ({ ua: req.headers['user-agent'] || 'unknown', ip: req.ip || '' });

const OAUTH_STATE_COOKIE = 'vex_oauth_state';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  const user = await authService.registerUser(name, email, password, role);
  audit({ actor: String(user._id), action: 'auth.register', entity: 'User', entityId: String(user._id), ip: req.ip });
  res.status(201).json({ success: true, message: 'Account created. Check your email to verify your account.', data: { user } });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  await authService.verifyEmailToken(String(req.query.token || ''));
  res.json({ success: true, message: 'Email verified. You can now sign in.' });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const result = await authService.authenticate(email, password);
  if ('twoFactorToken' in result) {
    return res.json({ success: true, data: { requiresTwoFactor: true, twoFactorToken: result.twoFactorToken } });
  }
  const { ua, ip } = clientMeta(req);
  const { accessToken } = await issueTokens(result.user, res, ua, ip);
  if (req.body.guestId) await mergeGuestCart(String(result.user._id), req.body.guestId).catch(() => undefined);
  audit({ actor: String(result.user._id), action: 'auth.login', entity: 'User', ip: req.ip });
  res.json({ success: true, data: { accessToken, user: result.user } });
});

export const verifyTwoFactor = asyncHandler(async (req: Request, res: Response) => {
  const { twoFactorToken, code } = req.body;
  const user = await authService.completeTwoFactor(twoFactorToken, code);
  const { ua, ip } = clientMeta(req);
  const { accessToken } = await issueTokens(user, res, ua, ip);
  res.json({ success: true, data: { accessToken, user } });
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const raw = req.cookies?.[REFRESH_COOKIE];
  if (!raw) throw ApiError.unauthorized('No refresh token');
  let payload;
  try { payload = verifyRefreshToken(raw); } catch { throw ApiError.unauthorized('Refresh token invalid or expired'); }
  const user = await User.findById(payload.sub).select('+sessions');
  if (!user) throw ApiError.unauthorized();
  const { accessToken } = await rotateTokens(raw, user, res);
  res.json({ success: true, data: { accessToken, user } });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const raw = req.cookies?.[REFRESH_COOKIE];
  if (raw) {
    try {
      const payload = verifyRefreshToken(raw);
      const user = await User.findById(payload.sub).select('+sessions');
      user?.sessions.id(payload.sid)?.deleteOne();
      await user?.save();
    } catch { /* already invalid */ }
  }
  clearRefreshCookie(res);
  res.json({ success: true, message: 'Signed out' });
});

export const logoutAll = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findById(req.user!._id).select('+sessions');
  if (user) { user.sessions.splice(0, user.sessions.length); await user.save(); }
  clearRefreshCookie(res);
  res.json({ success: true, message: 'Signed out from all devices' });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: req.user } });
});

export const listSessions = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user!._id).select('+sessions');
  const sessions = (user?.sessions ?? []).map((s) => ({
    id: String(s._id), userAgent: s.userAgent, ip: s.ip, createdAt: s.createdAt, lastUsedAt: s.lastUsedAt,
  }));
  res.json({ success: true, data: { sessions } });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const otp = await authService.requestPasswordReset(req.body.email);
  if (otp) {
    await enqueue('email', {
      to: req.body.email,
      subject: 'Your VEX password reset code',
      html: `<p>Your one-time code is <b>${otp}</b>. It expires in 10 minutes.</p>`,
    });
  }
  res.json({ success: true, message: 'If that email exists, a reset code has been sent.' });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body.email, req.body.otp, req.body.newPassword);
  res.json({ success: true, message: 'Password updated. Sign in with your new password.' });
});

export const setupTwoFactor = asyncHandler(async (req, res) => {
  const data = await authService.startTwoFactorSetup(req.user!);
  res.json({ success: true, data });
});

export const enableTwoFactor = asyncHandler(async (req, res) => {
  await authService.enableTwoFactor(String(req.user!._id), req.body.code);
  res.json({ success: true, message: 'Two-factor authentication enabled' });
});

// ---------------------------------------------------------------------------
// OAuth 2.0 social login (Google / GitHub)
// ---------------------------------------------------------------------------

/** Lets the frontend show only the social buttons the server has credentials for. */
export const oauthProviders = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: { providers: oauthService.enabledProviders() } });
});

/** Only relative, single-slash paths are honoured — blocks open-redirect abuse. */
const safeRedirect = (value: unknown): string => {
  const v = typeof value === 'string' ? value : '';
  return v.startsWith('/') && !v.startsWith('//') ? v : '/';
};

const oauthStateCookieOptions = () => ({
  httpOnly: true,
  secure: env.isProd,
  sameSite: 'lax' as const,
  path: '/api/v1/auth',
  maxAge: 10 * 60 * 1000,
});

/** Step 1: redirect the browser to the provider's consent screen. */
export const oauthStart = asyncHandler(async (req: Request, res: Response) => {
  const provider = String(req.params.provider);
  if (!oauthService.isProvider(provider)) throw ApiError.notFound('Unknown sign-in provider');

  const nonce = randomToken(16);
  const state = signOAuthState({
    provider,
    nonce,
    redirect: safeRedirect(req.query.redirect),
    guestId: typeof req.query.guestId === 'string' ? req.query.guestId : undefined,
  });
  // Double-submit CSRF defence: the same signed state lives in a cookie and the URL.
  res.cookie(OAUTH_STATE_COOKIE, state, oauthStateCookieOptions());
  res.redirect(oauthService.buildAuthorizeUrl(provider, state));
});

/** Step 2: provider redirects back here with an auth code; we mint our own session. */
export const oauthCallback = asyncHandler(async (req: Request, res: Response) => {
  const provider = String(req.params.provider);
  const fail = (reason: string) => res.redirect(`${env.clientUrl}/login?error=${encodeURIComponent(reason)}`);

  if (!oauthService.isProvider(provider)) return fail('Unknown sign-in provider');
  if (req.query.error) return fail('Sign-in was cancelled');

  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  const cookieState = req.cookies?.[OAUTH_STATE_COOKIE];
  res.clearCookie(OAUTH_STATE_COOKIE, { path: '/api/v1/auth' });

  // CSRF: the state in the URL must match the one we set on the cookie.
  if (!code || !state || !cookieState || state !== cookieState) return fail('Invalid or expired sign-in session');

  let payload;
  try {
    payload = verifyOAuthState(state);
  } catch {
    return fail('Sign-in session expired, please try again');
  }
  if (payload.type !== 'oauth_state' || payload.provider !== provider) return fail('Invalid sign-in session');

  try {
    const profile = await oauthService.exchangeCodeForProfile(provider, code);
    const { user, created } = await oauthService.findOrCreateOAuthUser(provider, profile);

    const { ua, ip } = clientMeta(req);
    await issueTokens(user, res, ua, ip);
    if (payload.guestId) await mergeGuestCart(String(user._id), payload.guestId).catch(() => undefined);
    audit({ actor: String(user._id), action: created ? 'auth.oauth_register' : 'auth.oauth_login', entity: 'User', entityId: String(user._id), ip: req.ip, meta: { provider } });
    logger.info(`OAuth ${created ? 'signup' : 'login'} via ${provider}: ${user.email} (${user._id})`);

    // No token in the URL — the SPA exchanges the freshly-set refresh cookie for an access token.
    return res.redirect(`${env.clientUrl}/oauth/callback?redirect=${encodeURIComponent(payload.redirect)}`);
  } catch (err) {
    const message = err instanceof ApiError ? err.message : 'Social sign-in failed, please try again';
    return fail(message);
  }
});
