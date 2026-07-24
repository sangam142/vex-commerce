import { RequestHandler } from 'express';
import { ApiError } from '../utils/ApiError';
import { verifyAccessToken } from '../utils/jwt';
import { User } from '../models/User';
import { asyncHandler } from '../utils/asyncHandler';

function extractToken(header?: string): string | null {
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7);
}

export const requireAuth: RequestHandler = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req.headers.authorization);
  if (!token) throw ApiError.unauthorized();
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw ApiError.unauthorized('Session expired, refresh your token');
  }
  if (payload.type !== 'access') throw ApiError.unauthorized();
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive || user.deletedAt) throw ApiError.unauthorized('Account unavailable');
  req.user = user;
  next();
});

export const optionalAuth: RequestHandler = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req.headers.authorization);
  if (token) {
    try {
      const payload = verifyAccessToken(token);
      const user = await User.findById(payload.sub);
      if (user && user.isActive) req.user = user;
    } catch { /* anonymous */ }
  }
  next();
});
