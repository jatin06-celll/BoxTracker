import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { sanitizeMongoInput } from './middleware/sanitize.middleware.js';
import { createApiRouter } from './routes/index.js';
import { publicTrackingRouter } from './routes/tracking.routes.js';
import type { AppOptions } from './types/express.js';
import { AppError } from './utils/AppError.js';
import type { EnvConfig } from './validators/env.validator.js';

/**
 * Creates and configures the Express application.
 */
export function createApp(env: EnvConfig, options: AppOptions = {}): express.Express {
  const app = express();
  app.locals.env = env;
  if (options.gmailOAuthClient) {
    app.locals.gmailOAuthClient = options.gmailOAuthClient;
  }
  if (options.smtpDeps) {
    app.locals.smtpDeps = options.smtpDeps;
  }
  if (options.emailDeps) {
    app.locals.emailDeps = options.emailDeps;
  }
  if (options.trackingDeps) {
    app.locals.trackingDeps = options.trackingDeps;
  }
  if (options.aiDeps) {
    app.locals.aiDeps = options.aiDeps;
  }

  app.disable('x-powered-by');
  if (env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
  }
  app.use(helmet());

  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new AppError(`Origin ${origin} not allowed by CORS`, 403, 'CORS_FORBIDDEN'));
      },
      credentials: true
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use(sanitizeMongoInput);

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: options.apiRateLimitMax ?? 300,
    standardHeaders: true,
    legacyHeaders: false
  });

  app.use('/t', publicTrackingRouter);
  app.use('/api/v1', apiLimiter, createApiRouter(options));

  if (env.SERVE_CLIENT === 'true') {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const clientDistDir = path.resolve(__dirname, '../../..', 'client/dist');
    const indexHtmlPath = path.join(clientDistDir, 'index.html');
    if (fs.existsSync(indexHtmlPath)) {
      app.use(express.static(clientDistDir));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api/') || req.path.startsWith('/t/')) {
          return next();
        }
        return res.sendFile(indexHtmlPath);
      });
    }
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
