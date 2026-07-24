import http from 'http';
import app from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { connectDB, disconnectDB } from './config/db';
import { initSocket } from './sockets';
import { registerEventHandlers } from './events/handlers';
import { initJobs } from './jobs/queues';
import { startCron } from './jobs/cron';

async function main(): Promise<void> {
  await connectDB();
  const server = http.createServer(app);
  initSocket(server);
  registerEventHandlers();
  initJobs();
  startCron();

  server.listen(env.port, () => {
    logger.info(`VEX API running on http://localhost:${env.port} (${env.nodeEnv})`);
    logger.info(`Swagger docs at http://localhost:${env.port}/api/docs`);
  });

  const shutdown = async (signal: string) => {
    logger.info(`${signal} received, shutting down`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((err) => {
  logger.error(`Fatal startup error: ${err.message}`);
  process.exit(1);
});
