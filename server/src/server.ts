import type { Server } from 'node:http';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { loadEnv } from './config/env.js';
import { logger } from './utils/logger.js';
import type { EnvConfig } from './validators/env.validator.js';

let httpServer: Server | null = null;
let isShuttingDown = false;

async function shutdown(signal: string, exitCode = 0) {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  logger.info('Shutdown initiated', { signal });

  try {
    if (httpServer) {
      const serverToClose = httpServer;
      await new Promise<void>((resolve, reject) => {
        serverToClose.close((err?: Error) => (err ? reject(err) : resolve()));
      });
      logger.info('HTTP server closed');
    }

    await disconnectDatabase();
    process.exit(exitCode);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error('Error during graceful shutdown', { error: message });
    process.exit(1);
  }
}

async function bootstrap() {
  let env: EnvConfig;
  try {
    env = loadEnv();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error('Startup configuration validation failed', { error: message });
    process.exit(1);
  }

  try {
    process.env.TZ = env.APP_TIMEZONE || 'Asia/Kolkata';
    await connectDatabase(env.MONGODB_URI);

    const app = createApp(env);
    httpServer = app.listen(env.PORT, () => {
      logger.info('BoxTracker API server listening', {
        port: env.PORT,
        environment: env.NODE_ENV
      });
    });

    httpServer.on('error', (err: Error) => {
      logger.error('HTTP server error', { error: err.message });
      shutdown('HTTP_SERVER_ERROR', 1);
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error('Failed to start BoxTracker server', { error: message });
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  }
}

process.on('SIGINT', () => shutdown('SIGINT', 0));
process.on('SIGTERM', () => shutdown('SIGTERM', 0));

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', {
    error: reason instanceof Error ? reason.message : String(reason)
  });
  shutdown('UNHANDLED_REJECTION', 1);
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception', { error: err.message });
  shutdown('UNCAUGHT_EXCEPTION', 1);
});

bootstrap();
