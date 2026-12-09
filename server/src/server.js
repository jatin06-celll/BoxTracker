import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { loadEnv } from './config/env.js';
import { logger } from './utils/logger.js';

let httpServer = null;
let isShuttingDown = false;

async function shutdown(signal, exitCode = 0) {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  logger.info('Shutdown initiated', { signal });

  try {
    if (httpServer) {
      await new Promise((resolve, reject) => {
        httpServer.close((err) => (err ? reject(err) : resolve()));
      });
      logger.info('HTTP server closed');
    }

    await disconnectDatabase();
    process.exit(exitCode);
  } catch (err) {
    logger.error('Error during graceful shutdown', { error: err?.message });
    process.exit(1);
  }
}

async function bootstrap() {
  let env;
  try {
    env = loadEnv();
  } catch (err) {
    logger.error('Startup configuration validation failed', { error: err.message });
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

    httpServer.on('error', (err) => {
      logger.error('HTTP server error', { error: err.message });
      shutdown('HTTP_SERVER_ERROR', 1);
    });
  } catch (err) {
    logger.error('Failed to start BoxTracker server', { error: err.message });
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
