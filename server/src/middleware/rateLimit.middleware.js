import rateLimit from 'express-rate-limit';

/**
 * Creates a rate limiter for authentication endpoints.
 * @param {{ max?: number, windowMs?: number }} [options]
 */
export function createAuthRateLimiter({ max = 30, windowMs = 15 * 60 * 1000 } = {}) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler(_req, res) {
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many authentication attempts. Please try again later.'
        }
      });
    }
  });
}
