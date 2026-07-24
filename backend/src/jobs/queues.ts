import { Queue, Worker } from 'bullmq';
import { env } from '../config/env';
import { logger } from '../config/logger';

/**
 * Background job layer. Uses BullMQ (Redis) when REDIS_URL is configured;
 * otherwise runs jobs inline on the next tick so the app still works
 * without extra infrastructure.
 */
type JobHandler = (data: Record<string, unknown>) => Promise<void>;

const handlers = new Map<string, JobHandler>();
let queue: Queue | null = null;

export function registerJob(name: string, handler: JobHandler): void {
  handlers.set(name, handler);
}

export function initJobs(): void {
  if (!env.redisUrl) {
    logger.info('Jobs: running inline (no REDIS_URL configured)');
    return;
  }
  const connection = { url: env.redisUrl } as { url: string };
  queue = new Queue('vex-jobs', { connection });
  new Worker(
    'vex-jobs',
    async (job) => {
      const handler = handlers.get(job.name);
      if (!handler) return logger.warn(`No handler for job ${job.name}`);
      await handler(job.data as Record<string, unknown>);
    },
    { connection }
  );
  logger.info('Jobs: BullMQ worker started');
}

export async function enqueue(name: string, data: Record<string, unknown>): Promise<void> {
  if (queue) {
    await queue.add(name, data, { attempts: 3, backoff: { type: 'exponential', delay: 2000 }, removeOnComplete: 100 });
    return;
  }
  const handler = handlers.get(name);
  if (handler) setImmediate(() => handler(data).catch((e) => logger.error(`inline job ${name} failed: ${e.message}`)));
}
