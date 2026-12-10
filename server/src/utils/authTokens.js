import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

export const REFRESH_COOKIE_NAME = 'bt_refresh_token';
export const CSRF_COOKIE_NAME = 'XSRF-TOKEN';
export const CSRF_HEADER_NAME = 'x-csrf-token';

/**
 * Signs a short-lived JWT access token containing only subject and role.
 * @param {{ id: string, role: string }} user
 * @param {{ JWT_ACCESS_SECRET: string, JWT_ACCESS_EXPIRES_IN: string }} env
 */
export function signAccessToken(user, env) {
  return jwt.sign(
    {
      sub: String(user.id),
      role: user.role
    },
    env.JWT_ACCESS_SECRET,
    {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      issuer: 'boxtracker-api'
    }
  );
}

/**
 * Verifies a JWT access token and returns its decoded payload.
 * @param {string} token
 * @param {{ JWT_ACCESS_SECRET: string }} env
 */
export function verifyAccessToken(token, env) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, {
    issuer: 'boxtracker-api'
  });
}

/**
 * Generates an unpredictable opaque refresh token.
 */
export function generateRefreshToken() {
  return crypto.randomBytes(48).toString('hex');
}

/**
 * Generates an unpredictable CSRF double-submit token.
 */
export function generateCsrfToken() {
  return crypto.randomBytes(24).toString('hex');
}

/**
 * Hashes a token using SHA-256 for safe database storage.
 * @param {string} rawToken
 */
export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

/**
 * Hashes an IP address so raw client IPs are not stored in session records.
 * @param {string | undefined} ip
 */
export function hashIp(ip) {
  return crypto.createHash('sha256').update(ip || '').digest('hex').slice(0, 16);
}

export function resolveCookieSameSite(env) {
  if (env.NODE_ENV !== 'production') return 'lax';
  try {
    const feOrigin = new URL(env.FRONTEND_URL).origin;
    const apiOrigin = new URL(env.TRACKING_BASE_URL).origin;
    return feOrigin !== apiOrigin ? 'none' : 'lax';
  } catch {
    return 'lax';
  }
}

/**
 * Sets HttpOnly refresh cookie and readable CSRF double-submit cookie.
 */
export function setAuthCookies(res, { refreshToken, csrfToken, env }) {
  const isProduction = env.NODE_ENV === 'production';
  const sameSite = resolveCookieSameSite(env);
  const maxAgeMs = env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000;

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite,
    path: '/api/v1/auth',
    maxAge: maxAgeMs
  });

  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure: isProduction,
    sameSite,
    path: '/',
    maxAge: maxAgeMs
  });
}

/**
 * Clears auth and CSRF cookies.
 */
export function clearAuthCookies(res, env) {
  const isProduction = env.NODE_ENV === 'production';
  const sameSite = resolveCookieSameSite(env);

  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite,
    path: '/api/v1/auth'
  });

  res.clearCookie(CSRF_COOKIE_NAME, {
    httpOnly: false,
    secure: isProduction,
    sameSite,
    path: '/'
  });
}
