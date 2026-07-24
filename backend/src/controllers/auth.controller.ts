import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import * as authService from '../services/auth.service';
import { issueTokens, rotateTokens, clearRefreshCookie, REFRESH_COOKIE } from '../services/token.service';
import { verifyRefreshToken } from '../utils/jwt';
import { User } from '../models/User';
import { mergeGuestCart } from '../services/cart.service';
import { enqueue } from '../jobs/queues';
import { audit } from '../services/audit.service';

const clientMeta = (req: Request) => ({ ua: req.headers['user-agent'] || 'unknown', ip: req.ip || '' });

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
