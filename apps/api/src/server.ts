import { prisma } from '@propertysphere/database';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { log } from './lib/logger.js';

const app = createApp();

if (!process.env.VERCEL) {
  const server = app.listen(env.port, () => {
    log('info', `PropertySphere API listening on port ${env.port}`, { env: env.nodeEnv });
  });

  async function shutdown(signal: string) {
    log('info', `Received ${signal}, starting graceful shutdown`);
    server.close(async () => {
      await prisma.$disconnect();
      log('info', 'HTTP server and database connections closed cleanly');
      process.exit(0);
    });
  }

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

export default app;
