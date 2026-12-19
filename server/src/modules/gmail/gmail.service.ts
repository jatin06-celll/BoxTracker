import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { ConnectedAccount, User } from '../../models/index.js';
import { AppError } from '../../utils/AppError.js';
import { decryptJson, encryptJson } from '../../utils/crypto.js';
import { logger } from '../../utils/logger.js';
import { findOwnedById, findOwnedMany } from '../../utils/tenantScope.js';
import type { EnvConfig } from '../../validators/env.validator.js';
import {
  createGmailOAuthClient,
  GMAIL_OAUTH_SCOPES,
  isGmailConfigured
} from './gmail.oauth.js';

export const GMAIL_STATE_COOKIE = 'bt_gmail_oauth_state';
const TOKEN_REFRESH_BUFFER_MS = 60 * 1000;

function assertGmailConfigured(env: EnvConfig) {
  if (!isGmailConfigured(env)) {
    throw new AppError(
      'Google OAuth is not configured on this server. See docs/HUMAN_ACTION_REQUIRED.md.',
      503,
      'GMAIL_NOT_CONFIGURED'
    );
  }
}

/**
 * Generates a signed OAuth state JWT and nonce cookie value, then returns the Google consent URL.
 */
export function createGmailConnectSession(
  userId: string,
  env: EnvConfig,
  oauthClient: any = createGmailOAuthClient()
) {
  assertGmailConfigured(env);

  const nonce = crypto.randomBytes(24).toString('hex');
  const state = jwt.sign(
    { sub: String(userId), nonce, purpose: 'gmail_oauth' },
    env.JWT_ACCESS_SECRET,
    { expiresIn: '10m', issuer: 'boxtracker-api' }
  );

  const authUrl = oauthClient.buildConsentUrl({
    clientId: env.GOOGLE_CLIENT_ID,
    redirectUri: env.GOOGLE_REDIRECT_URI,
    state
  });

  return { authUrl, nonce };
}

/**
 * Creates a short-lived signed launch token so the browser can start OAuth via
 * a first-party top-level navigation to the callback origin.
 */
export function createGmailOAuthLaunchToken(userId: string, env: EnvConfig): string {
  assertGmailConfigured(env);

  return jwt.sign(
    { sub: String(userId), purpose: 'gmail_oauth_start' },
    env.JWT_ACCESS_SECRET,
    { expiresIn: '2m', issuer: 'boxtracker-api' }
  );
}

/**
 * Verifies the short-lived launch token and returns the authenticated userId.
 */
export function verifyGmailOAuthLaunchToken(token: string, env: EnvConfig): string {
  assertGmailConfigured(env);

  if (!token) {
    throw new AppError('Missing OAuth launch token.', 400, 'OAUTH_STATE_INVALID');
  }

  let decoded: any;
  try {
    decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, { issuer: 'boxtracker-api' });
  } catch {
    throw new AppError('Invalid or expired OAuth launch token.', 400, 'OAUTH_STATE_INVALID');
  }

  if (decoded.purpose !== 'gmail_oauth_start' || typeof decoded.sub !== 'string' || !decoded.sub) {
    throw new AppError('Invalid OAuth launch token payload.', 400, 'OAUTH_STATE_INVALID');
  }

  return decoded.sub;
}

/**
 * Builds the first-party OAuth start URL on the same origin as GOOGLE_REDIRECT_URI.
 */
export function buildGmailLaunchUrl(userId: string, env: EnvConfig): string {
  const token = createGmailOAuthLaunchToken(userId, env);
  const callbackOrigin = new URL(env.GOOGLE_REDIRECT_URI!).origin;
  return `${callbackOrigin}/api/v1/integrations/gmail/start?token=${encodeURIComponent(token)}`;
}

/**
 * Verifies the OAuth callback state + cookie nonce, exchanges code for tokens,
 * fetches Google profile, encrypts tokens with AES-256-GCM, and upserts ConnectedAccount.
 */
export async function handleGmailOAuthCallback(
  {
    code,
    state,
    cookieNonce,
    oauthError
  }: { code?: string; state?: string; cookieNonce?: string; oauthError?: string },
  env: EnvConfig,
  oauthClient: any = createGmailOAuthClient()
) {
  assertGmailConfigured(env);

  if (oauthError) {
    throw new AppError(`Google OAuth consent failed: ${oauthError}`, 400, 'OAUTH_CONSENT_DENIED');
  }
  if (!code || !state || !cookieNonce) {
    throw new AppError('Missing OAuth callback parameters or state cookie.', 400, 'OAUTH_STATE_INVALID');
  }

  let decoded: any;
  try {
    decoded = jwt.verify(state, env.JWT_ACCESS_SECRET, { issuer: 'boxtracker-api' });
  } catch {
    throw new AppError('Invalid or expired OAuth state.', 400, 'OAUTH_STATE_INVALID');
  }

  if (decoded.purpose !== 'gmail_oauth' || !decoded.sub || typeof decoded.nonce !== 'string') {
    throw new AppError('Invalid OAuth state payload.', 400, 'OAUTH_STATE_INVALID');
  }

  const nonceBuf = Buffer.from(decoded.nonce, 'utf8');
  const cookieBuf = Buffer.from(cookieNonce, 'utf8');
  if (nonceBuf.length !== cookieBuf.length || !crypto.timingSafeEqual(nonceBuf, cookieBuf)) {
    throw new AppError('OAuth state mismatch.', 403, 'OAUTH_STATE_MISMATCH');
  }

  const user = await User.findById(decoded.sub);
  if (!user || user.status !== 'active') {
    throw new AppError('User account is not active.', 403, 'ACCOUNT_INACTIVE');
  }

  const tokens = await oauthClient.exchangeCodeForTokens({
    code,
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
    redirectUri: env.GOOGLE_REDIRECT_URI
  });

  if (!tokens.access_token) {
    throw new AppError('Google did not return an access token.', 502, 'OAUTH_TOKEN_EXCHANGE_FAILED');
  }

  const profile = await oauthClient.fetchUserProfile({ accessToken: tokens.access_token });
  const emailAddress = (profile.email || '').trim().toLowerCase();
  if (!emailAddress) {
    throw new AppError('Google profile did not include an email address.', 502, 'OAUTH_PROFILE_INCOMPLETE');
  }

  const existing = await ConnectedAccount.findOne({
    userId: user._id,
    provider: 'gmail',
    emailAddress
  }).select('+encryptedCredentials');

  const prev = existing?.encryptedCredentials
    ? decryptJson(existing.encryptedCredentials as any, env.CREDENTIAL_ENCRYPTION_KEY)
    : null;
  let refreshTokenToStore = tokens.refresh_token || (prev?.refreshToken as string | undefined) || null;

  if (!refreshTokenToStore) {
    throw new AppError(
      'Google did not return a refresh token. Please revoke app access in Google Account and reconnect.',
      400,
      'OAUTH_REFRESH_TOKEN_MISSING'
    );
  }

  const encryptedCredentials = encryptJson(
    {
      accessToken: tokens.access_token,
      refreshToken: refreshTokenToStore
    },
    env.CREDENTIAL_ENCRYPTION_KEY
  );

  const expiresInSec = Number(tokens.expires_in) || 3600;
  const tokenExpiresAt = new Date(Date.now() + expiresInSec * 1000);
  const scopes =
    typeof tokens.scope === 'string' && tokens.scope.trim()
      ? tokens.scope.trim().split(/\s+/)
      : GMAIL_OAUTH_SCOPES;

  const account = await ConnectedAccount.findOneAndUpdate(
    { userId: user._id, provider: 'gmail', emailAddress },
    {
      $set: {
        displayName: profile.name || '',
        status: 'connected',
        encryptedCredentials,
        oauthScopes: scopes,
        tokenExpiresAt,
        lastVerifiedAt: new Date(),
        lastError: null
      }
    },
    { upsert: true, new: true, runValidators: true }
  );

  return account.toJSON();
}

/**
 * Lists all Gmail connected accounts owned by the authenticated user.
 */
export async function listGmailAccounts(userId: string) {
  const accounts = await findOwnedMany(
    ConnectedAccount,
    userId,
    { provider: 'gmail' },
    { sort: { updatedAt: -1 } }
  );
  return accounts.map((acc) => acc.toJSON());
}

/**
 * Ensures a valid Gmail access token for the owned ConnectedAccount, refreshing if near expiry.
 */
export async function ensureFreshGmailAccessToken(
  accountId: string,
  userId: string,
  env: EnvConfig,
  { forceRefresh = false, oauthClient = createGmailOAuthClient() }: { forceRefresh?: boolean; oauthClient?: any } = {}
) {
  assertGmailConfigured(env);

  const account = await findOwnedById(ConnectedAccount, accountId, userId, {
    select: '+encryptedCredentials',
    label: 'ConnectedAccount'
  });

  if (account.provider !== 'gmail') {
    throw new AppError('Account is not a Gmail integration.', 400, 'INVALID_PROVIDER');
  }

  if (account.status === 'disconnected' || !account.encryptedCredentials) {
    throw new AppError('Gmail account is disconnected.', 400, 'ACCOUNT_DISCONNECTED');
  }

  const credentials = decryptJson(account.encryptedCredentials, env.CREDENTIAL_ENCRYPTION_KEY) as {
    accessToken?: string;
    refreshToken?: string;
  };

  const isStillValid =
    !forceRefresh &&
    credentials.accessToken &&
    account.tokenExpiresAt &&
    account.tokenExpiresAt.getTime() - Date.now() > TOKEN_REFRESH_BUFFER_MS;

  if (isStillValid) {
    return {
      accessToken: credentials.accessToken,
      account: account.toJSON(),
      refreshed: false
    };
  }

  if (!credentials.refreshToken) {
    account.status = 'revoked';
    account.lastError = 'Missing refresh token.';
    await account.save();
    throw new AppError('Gmail refresh token is missing. Please reconnect.', 401, 'GMAIL_TOKEN_REVOKED');
  }

  try {
    const refreshed = await oauthClient.refreshAccessToken({
      refreshToken: credentials.refreshToken,
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET
    });

    const newAccessToken = refreshed.access_token;
    const newRefreshToken = refreshed.refresh_token || credentials.refreshToken;
    const expiresInSec = Number(refreshed.expires_in) || 3600;

    account.encryptedCredentials = encryptJson(
      { accessToken: newAccessToken, refreshToken: newRefreshToken },
      env.CREDENTIAL_ENCRYPTION_KEY
    );
    account.tokenExpiresAt = new Date(Date.now() + expiresInSec * 1000);
    account.status = 'connected';
    account.lastVerifiedAt = new Date();
    account.lastError = null;
    await account.save();

    return {
      accessToken: newAccessToken,
      account: account.toJSON(),
      refreshed: true
    };
  } catch (err: any) {
    if (err.oauthError === 'invalid_grant') {
      account.status = 'revoked';
      account.lastError = 'Google OAuth access was revoked or expired.';
      await account.save();
      throw new AppError(
        'Gmail authorization was revoked. Please reconnect your account.',
        401,
        'GMAIL_TOKEN_REVOKED'
      );
    }

    account.status = 'error';
    account.lastError = err.message?.slice(0, 500) || 'Token refresh failed.';
    await account.save();
    throw new AppError('Failed to refresh Gmail access token.', 502, 'GMAIL_REFRESH_FAILED');
  }
}

/**
 * Revokes the OAuth token at Google (best-effort) and disconnects the owned account.
 */
export async function disconnectGmailAccount(
  accountId: string,
  userId: string,
  env: EnvConfig,
  oauthClient: any = createGmailOAuthClient()
) {
  const account = await findOwnedById(ConnectedAccount, accountId, userId, {
    select: '+encryptedCredentials',
    label: 'ConnectedAccount'
  });

  if (account.provider !== 'gmail') {
    throw new AppError('Account is not a Gmail integration.', 400, 'INVALID_PROVIDER');
  }

  if (account.encryptedCredentials) {
    try {
      const creds = decryptJson(account.encryptedCredentials, env.CREDENTIAL_ENCRYPTION_KEY) as {
        accessToken?: string;
        refreshToken?: string;
      };
      const tokenToRevoke = creds.refreshToken || creds.accessToken;
      if (tokenToRevoke) {
        await oauthClient.revokeToken({ token: tokenToRevoke });
      }
    } catch (err: any) {
      logger.warn('Best-effort Google token revocation failed during disconnect', {
        accountId: String(account._id),
        error: err.message
      });
    }
  }

  account.encryptedCredentials = null;
  account.status = 'disconnected';
  account.tokenExpiresAt = null;
  account.lastError = null;
  await account.save();

  return account.toJSON();
}
