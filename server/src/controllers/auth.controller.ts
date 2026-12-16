import type { NextFunction, Request, Response } from 'express';
import * as authService from '../services/auth.service.js';
import {
  clearAuthCookies,
  REFRESH_COOKIE_NAME,
  setAuthCookies
} from '../utils/authTokens.js';

/**
 * POST /api/v1/auth/register
 */
export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const env = req.app.locals.env;
    const { user, accessToken, refreshToken, csrfToken } = await authService.registerUser(
      {
        name: req.body.name,
        email: req.body.email,
        password: req.body.password,
        userAgent: req.get('user-agent'),
        ip: req.ip
      },
      env
    );

    setAuthCookies(res, { refreshToken, csrfToken, env });

    res.status(201).json({
      success: true,
      data: {
        user,
        accessToken
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/auth/login
 */
export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const env = req.app.locals.env;
    const { user, accessToken, refreshToken, csrfToken } = await authService.loginUser(
      {
        email: req.body.email,
        password: req.body.password,
        userAgent: req.get('user-agent'),
        ip: req.ip
      },
      env
    );

    setAuthCookies(res, { refreshToken, csrfToken, env });

    res.status(200).json({
      success: true,
      data: {
        user,
        accessToken
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/v1/auth/refresh
 */
export async function refresh(req: Request, res: Response, next: NextFunction) {
  try {
    const env = req.app.locals.env;
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

    const { user, accessToken, refreshToken, csrfToken } = await authService.refreshUserSession(
      {
        rawRefreshToken,
        userAgent: req.get('user-agent'),
        ip: req.ip
      },
      env
    );

    setAuthCookies(res, { refreshToken, csrfToken, env });

    res.status(200).json({
      success: true,
      data: {
        user,
        accessToken
      }
    });
  } catch (err: any) {
    if (err?.statusCode === 401 || err?.statusCode === 403) {
      clearAuthCookies(res, req.app.locals.env);
    }
    next(err);
  }
}

/**
 * POST /api/v1/auth/logout
 */
export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    const env = req.app.locals.env;
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

    await authService.logoutUser({ rawRefreshToken });
    clearAuthCookies(res, env);

    res.status(200).json({
      success: true,
      data: {
        message: 'Logged out successfully.'
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/auth/me
 */
export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await authService.getCurrentUser(req.user!.id);
    res.status(200).json({
      success: true,
      data: {
        user
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/v1/auth/me
 */
export async function updateMe(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await authService.updateCurrentUser(req.user!.id, req.body);
    res.status(200).json({
      success: true,
      data: {
        user
      }
    });
  } catch (err) {
    next(err);
  }
}
