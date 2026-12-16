import { Router } from 'express';
import aiRoutes from './ai.routes.js';
import analyticsRoutes from './analytics.routes.js';
import { createAuthRouter } from './auth.routes.js';
import demoRoutes from './demo.routes.js';
import emailRoutes from './email.routes.js';
import gmailRoutes from './gmail.routes.js';
import healthRoutes from './health.routes.js';
import smtpRoutes from './smtp.routes.js';
import { apiTrackingRouter } from './tracking.routes.js';

/**
 * Creates the `/api/v1` API router.
 * @param {{ authRateLimitMax?: number, authRateLimitWindowMs?: number }} [options]
 */
import type { AppOptions } from '../types/express.js';

export function createApiRouter(options: AppOptions = {}) {
  const apiRouter = Router();

  apiRouter.use('/health', healthRoutes);
  apiRouter.use(
    '/auth',
    createAuthRouter({
      rateLimitMax: options.authRateLimitMax,
      rateLimitWindowMs: options.authRateLimitWindowMs
    })
  );
  apiRouter.use('/integrations/gmail', gmailRoutes);
  apiRouter.use('/integrations/smtp', smtpRoutes);
  apiRouter.use('/emails', emailRoutes);
  apiRouter.use('/tracking', apiTrackingRouter);
  apiRouter.use('/analytics', analyticsRoutes);
  apiRouter.use('/ai', aiRoutes);
  apiRouter.use('/demo', demoRoutes);

  return apiRouter;
}
