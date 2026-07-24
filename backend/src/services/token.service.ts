import { Response } from 'express';
import { Types } from 'mongoose';
import { UserDoc } from '../models/User';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { sha256 } from '../utils/crypto';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

export const REFRESH_COOKIE = 'vex_refresh';

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.isProd,
  sameSite: 'lax' as const,
  path: '/api/v1/auth',
  maxAge: env.jwt.refreshTtl * 1000,
});

/** Creates a session on the user and sets the rotating refresh cookie. */
export async function issueTokens(user: UserDoc, res: Response, userAgent = 'unknown', ip = '') {
  const sessionId = new Types.ObjectId();
  const refreshToken = signRefreshToken(String(user._id), String(sessionId));
  user.sessions.push({
    _id: sessionId,
    refreshTokenHash: sha256(refreshToken),
    userAgent,
    ip,
    createdAt: new Date(),
    lastUsedAt: new Date(),
  });
  if (user.sessions.length > 10) user.sessions.splice(0, user.sessions.length - 10);
  await user.save();
  res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions());
  return { accessToken: signAccessToken(String(user._id), user.role) };
}

/** Refresh-token rotation with reuse detection. */
export async function rotateTokens(rawToken: string, user: UserDoc, res: Response) {
  const payload = verifyRefreshToken(rawToken);
  const session = user.sessions.id(payload.sid);
  if (!session) throw ApiError.unauthorized('Session revoked');
  if (session.refreshTokenHash !== sha256(rawToken)) {
    // Token reuse detected — revoke every session for safety.
    user.sessions.splice(0, user.sessions.length);
    await user.save();
    throw ApiError.unauthorized('Refresh token reuse detected, all sessions revoked');
  }
  const newRefresh = signRefreshToken(String(user._id), String(session._id));
  session.refreshTokenHash = sha256(newRefresh);
  session.lastUsedAt = new Date();
  await user.save();
  res.cookie(REFRESH_COOKIE, newRefresh, cookieOptions());
  return { accessToken: signAccessToken(String(user._id), user.role) };
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE, { path: '/api/v1/auth' });
}
