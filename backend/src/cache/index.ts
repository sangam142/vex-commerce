import Redis from 'ioredis';
import { env } from '../config/env';
import { logger } from '../config/logger';

/**
 * Distributed cache backed by Redis when REDIS_URL is set,
 * with a transparent in-memory fallback for local development.
 */
let redis: Redis | null = null;

export function getRedis(): Redis | null {
  if (!env.redisUrl) return null;
  if (!redis) {
    redis = new Redis(env.redisUrl, { maxRetriesPerRequest: 2, lazyConnect: false });
    redis.on('connect', () => logger.info('Redis connected'));
    redis.on('error', (err) => logger.warn(`Redis error: ${err.message}`));
  }
  return redis;
}

const memory = new Map<string, { value: string; expiresAt: number }>();

export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const r = getRedis();
    if (r) {
      const raw = await r.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    }
  } catch { /* fall through to memory */ }
  const hit = memory.get(key);
  if (!hit) return null;
  if (hit.expiresAt < Date.now()) { memory.delete(key); return null; }
  return JSON.parse(hit.value) as T;
}

export async function cacheSet(key: string, value: unknown, ttlSeconds = 60): Promise<void> {
  const raw = JSON.stringify(value);
  try {
    const r = getRedis();
    if (r) { await r.set(key, raw, 'EX', ttlSeconds); return; }
  } catch { /* fall through */ }
  memory.set(key, { value: raw, expiresAt: Date.now() + ttlSeconds * 1000 });
}

export async function cacheDel(pattern: string): Promise<void> {
  try {
    const r = getRedis();
    if (r) {
      const keys = await r.keys(pattern);
      if (keys.length) await r.del(...keys);
      return;
    }
  } catch { /* fall through */ }
  const regex = new RegExp('^' + pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
  for (const key of memory.keys()) if (regex.test(key)) memory.delete(key);
}
