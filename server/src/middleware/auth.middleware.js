import { User } from '../models/User.model.js';
import { AppError } from '../utils/AppError.js';
import { verifyAccessToken } from '../utils/authTokens.js';

/**
 * Authenticates requests via `Authorization: Bearer <accessToken>`.
 * Derives `req.user` strictly from the verified JWT and database user record,
 * and enforces active account status.
 */
export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.get('authorization') || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    let payload;
    try {
      payload = verifyAccessToken(token, req.app.locals.env);
    } catch (err) {
      if (err?.name === 'TokenExpiredError') {
        throw new AppError('Access token has expired.', 401, 'TOKEN_EXPIRED');
      }
      throw new AppError('Invalid access token.', 401, 'INVALID_TOKEN');
    }

    if (!payload?.sub) {
      throw new AppError('Invalid access token.', 401, 'INVALID_TOKEN');
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      throw new AppError('Invalid access token.', 401, 'INVALID_TOKEN');
    }

    if (user.status !== 'active') {
      throw new AppError('Your account has been suspended.', 403, 'ACCOUNT_SUSPENDED');
    }

    req.user = {
      id: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status
    };

    next();
  } catch (err) {
    next(err);
  }
}
