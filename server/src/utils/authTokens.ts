import crypto from 'node:crypto';
import type { Response } from 'express';
import jwt, { type JwtPayload, type SignOptions } from 'jsonwebtoken';
import type { EnvConfig } from '../validators/env.validator.js';

export const REFRESH_COOKIE_NAME = 'bt_refresh_token';
export const CSRF_COOKIE_NAME = 'XSRF-TOKEN';
export const CSRF_HEADER_NAME = 'x-csrf-token';

/**
 * Signs a short-lived JWT access token containing only subject and role.
 * @param {{ id: string, role: string }} user
 * @param {{ JWT_ACCESS_SECRET: string, JWT_ACCESS_EXPIRES_IN: string }} env
 */
export function signAccessToken(
  user: { id: string; role?: string },
  env: Pick<EnvConfig, 'JWT_ACCESS_SECRET' | 'JWT_ACCESS_EXPIRES_IN'>
): string {
  return jwt.sign(
    {
      sub: String(user.id),
      role: user.role
    },
    env.JWT_ACCESS_SECRET,
    {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
      issuer: 'boxtracker-api'
    }
  );
}

export function verifyAccessToken(
  token: string,
  env: Pick<EnvConfig, 'JWT_ACCESS_SECRET'>
): JwtPayload | string {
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
export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function hashIp(ip?: string): string {
  return crypto.createHash('sha256').update(ip || '').digest('hex').slice(0, 16);
}

export function resolveCookieSameSite(env: Pick<EnvConfig, 'NODE_ENV' | 'FRONTEND_URL' | 'TRACKING_BASE_URL'>): 'lax' | 'none' {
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
export function setAuthCookies(
  res: Response,
  { refreshToken, csrfToken, env }: { refreshToken: string; csrfToken: string; env: EnvConfig }
) {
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
export function clearAuthCookies(res: Response, env: EnvConfig) {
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
