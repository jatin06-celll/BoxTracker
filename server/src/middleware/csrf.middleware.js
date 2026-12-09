import crypto from 'node:crypto';
import { AppError } from '../utils/AppError.js';
import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from '../utils/authTokens.js';

/**
 * Validates double-submit CSRF token (`XSRF-TOKEN` cookie == `X-CSRF-Token` header)
 * for cookie-authenticated state-changing endpoints.
 */
export function requireCsrf(req, _res, next) {
  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get(CSRF_HEADER_NAME);

  if (typeof cookieToken !== 'string' || typeof headerToken !== 'string' || !cookieToken || !headerToken) {
    return next(new AppError('Invalid or missing CSRF token.', 403, 'CSRF_INVALID'));
  }

  const cookieBuf = Buffer.from(cookieToken, 'utf8');
  const headerBuf = Buffer.from(headerToken, 'utf8');

  if (cookieBuf.length !== headerBuf.length || !crypto.timingSafeEqual(cookieBuf, headerBuf)) {
    return next(new AppError('Invalid or missing CSRF token.', 403, 'CSRF_INVALID'));
  }

  return next();
}
