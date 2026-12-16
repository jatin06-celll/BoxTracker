import { Router } from 'express';
import { login, logout, me, refresh, register, updateMe } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { requireCsrf } from '../middleware/csrf.middleware.js';
import { createAuthRateLimiter } from '../middleware/rateLimit.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { loginSchema, registerSchema, updateProfileSchema } from '../validators/auth.validator.js';

/**
 * Creates the `/api/v1/auth` router.
 * @param {{ rateLimitMax?: number, rateLimitWindowMs?: number }} [options]
 */
export function createAuthRouter(options: { rateLimitMax?: number; rateLimitWindowMs?: number } = {}) {
  const router = Router();
  const authLimiter = createAuthRateLimiter({
    max: options.rateLimitMax ?? 30,
    windowMs: options.rateLimitWindowMs ?? 15 * 60 * 1000
  });

  router.post('/register', authLimiter, validateBody(registerSchema), register);
  router.post('/login', authLimiter, validateBody(loginSchema), login);
  router.post('/refresh', authLimiter, requireCsrf, refresh);
  router.post('/logout', requireCsrf, logout);
  router.get('/me', requireAuth, me);
  router.patch('/me', requireAuth, validateBody(updateProfileSchema), updateMe);

  return router;
}
