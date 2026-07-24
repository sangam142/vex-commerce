import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export interface AccessPayload { sub: string; role: string; type: 'access' }
export interface RefreshPayload { sub: string; sid: string; type: 'refresh' }
export interface TempPayload { sub: string; type: 'twofactor' }

export const signAccessToken = (userId: string, role: string) =>
  jwt.sign({ sub: userId, role, type: 'access' }, env.jwt.accessSecret, { expiresIn: env.jwt.accessTtl });

export const signRefreshToken = (userId: string, sessionId: string) =>
  jwt.sign({ sub: userId, sid: sessionId, type: 'refresh' }, env.jwt.refreshSecret, { expiresIn: env.jwt.refreshTtl });

export const signTwoFactorToken = (userId: string) =>
  jwt.sign({ sub: userId, type: 'twofactor' }, env.jwt.accessSecret, { expiresIn: 300 });

export const verifyAccessToken = (token: string) =>
  jwt.verify(token, env.jwt.accessSecret) as jwt.JwtPayload & { sub: string; role: string; type: string };
export const verifyRefreshToken = (token: string) => jwt.verify(token, env.jwt.refreshSecret) as jwt.JwtPayload & RefreshPayload;
