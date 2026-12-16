import bcrypt from 'bcrypt';
import { RefreshSession } from '../models/RefreshSession.model.js';
import { User } from '../models/User.model.js';
import { AppError } from '../utils/AppError.js';
import {
  generateCsrfToken,
  generateRefreshToken,
  hashIp,
  hashToken,
  signAccessToken
} from '../utils/authTokens.js';
import { logger } from '../utils/logger.js';
import type { EnvConfig } from '../validators/env.validator.js';

interface SessionMeta {
  userAgent?: string;
  ip?: string;
}

async function issueSessionTokens(user: any, { userAgent, ip }: SessionMeta, env: EnvConfig) {
  const refreshToken = generateRefreshToken();
  const csrfToken = generateCsrfToken();
  const expiresAt = new Date(Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000);

  const session = await RefreshSession.create({
    userId: user._id,
    tokenHash: hashToken(refreshToken),
    expiresAt,
    userAgent: (userAgent || '').slice(0, 512),
    ipHash: hashIp(ip)
  });

  const accessToken = signAccessToken({ id: String(user._id), role: user.role }, env);

  return {
    session,
    accessToken,
    refreshToken,
    csrfToken
  };
}

/**
 * Registers a new user and opens an authenticated session.
 */
export async function registerUser(
  { name, email, password, userAgent, ip }: { name: string; email: string; password: string; userAgent?: string; ip?: string },
  env: EnvConfig
) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_ALREADY_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);

  let user;
  try {
    user = await User.create({
      name,
      email,
      passwordHash,
      lastLoginAt: new Date()
    });
  } catch (err: any) {
    if (err?.code === 11000) {
      throw new AppError('An account with this email already exists.', 409, 'EMAIL_ALREADY_EXISTS');
    }
    throw err;
  }

  const { accessToken, refreshToken, csrfToken } = await issueSessionTokens(
    user,
    { userAgent, ip },
    env
  );

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken,
    csrfToken
  };
}

/**
 * Authenticates an existing user with email and password.
 */
export async function loginUser(
  { email, password, userAgent, ip }: { email: string; password: string; userAgent?: string; ip?: string },
  env: EnvConfig
) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const isValidPassword = await bcrypt.compare(password, user.passwordHash);
  if (!isValidPassword) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  if (user.status !== 'active') {
    throw new AppError('Your account has been suspended.', 403, 'ACCOUNT_SUSPENDED');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const { accessToken, refreshToken, csrfToken } = await issueSessionTokens(
    user,
    { userAgent, ip },
    env
  );

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken,
    csrfToken
  };
}

/**
 * Rotates a valid refresh session and detects refresh-token reuse.
 */
export async function refreshUserSession(
  { rawRefreshToken, userAgent, ip }: { rawRefreshToken?: string; userAgent?: string; ip?: string },
  env: EnvConfig
) {
  if (!rawRefreshToken) {
    throw new AppError('Refresh token is missing.', 401, 'REFRESH_TOKEN_MISSING');
  }

  const tokenHash = hashToken(rawRefreshToken);
  const existingSession = await RefreshSession.findOne({ tokenHash });

  if (!existingSession) {
    throw new AppError('Invalid refresh session.', 401, 'INVALID_REFRESH_SESSION');
  }

  // Reuse detection: if a previously rotated/revoked token is presented, revoke all user sessions
  if (existingSession.revokedAt) {
    await RefreshSession.updateMany(
      { userId: existingSession.userId, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: 'token_reuse_detected' } }
    );
    logger.warn('Refresh token reuse detected; revoked all active user sessions', {
      userId: String(existingSession.userId)
    });
    throw new AppError('Refresh session has been revoked.', 401, 'SESSION_REVOKED');
  }

  if (existingSession.expiresAt <= new Date()) {
    existingSession.revokedAt = new Date();
    existingSession.revokedReason = 'expired';
    await existingSession.save();
    throw new AppError('Refresh session has expired.', 401, 'REFRESH_TOKEN_EXPIRED');
  }

  const user = await User.findById(existingSession.userId);
  if (!user) {
    throw new AppError('Invalid refresh session.', 401, 'INVALID_REFRESH_SESSION');
  }

  if (user.status !== 'active') {
    existingSession.revokedAt = new Date();
    existingSession.revokedReason = 'account_suspended';
    await existingSession.save();
    throw new AppError('Your account has been suspended.', 403, 'ACCOUNT_SUSPENDED');
  }

  const { session: newSession, accessToken, refreshToken, csrfToken } = await issueSessionTokens(
    user,
    { userAgent, ip },
    env
  );

  existingSession.revokedAt = new Date();
  existingSession.revokedReason = 'rotated';
  existingSession.replacedBySessionId = newSession._id;
  await existingSession.save();

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken,
    csrfToken
  };
}

/**
 * Revokes the current refresh session if present.
 */
export async function logoutUser({ rawRefreshToken }: { rawRefreshToken?: string }) {
  if (!rawRefreshToken) {
    return;
  }

  const tokenHash = hashToken(rawRefreshToken);
  await RefreshSession.findOneAndUpdate(
    { tokenHash, revokedAt: null },
    { $set: { revokedAt: new Date(), revokedReason: 'user_logout' } }
  );
}

/**
 * Fetches the authenticated user's profile by verified user ID.
 */
export async function getCurrentUser(userId: string) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }
  return user.toJSON();
}

/**
 * Updates the authenticated user's name and/or preferences.
 */
export async function updateCurrentUser(userId: string, payload: Record<string, any>) {
  const updates: Record<string, unknown> = {};
  if (payload.name !== undefined) {
    updates.name = payload.name;
  }
  if (payload.preferences) {
    if (payload.preferences.aiConsent !== undefined) {
      updates['preferences.aiConsent'] = payload.preferences.aiConsent;
    }
    if (payload.preferences.defaultTrackingEnabled !== undefined) {
      updates['preferences.defaultTrackingEnabled'] = payload.preferences.defaultTrackingEnabled;
    }
    if (payload.preferences.timezone !== undefined) {
      updates['preferences.timezone'] = payload.preferences.timezone;
    }
  }

  const user = await User.findByIdAndUpdate(userId, { $set: updates }, { new: true, runValidators: true });
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }
  return user.toJSON();
}
