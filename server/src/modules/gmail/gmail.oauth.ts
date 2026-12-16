const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v2/userinfo';
const GOOGLE_REVOKE_URL = 'https://oauth2.googleapis.com/revoke';

export const GMAIL_OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile'
];

/**
 * Checks whether Google OAuth credentials are configured in env.
 */
import type { EnvConfig } from '../../validators/env.validator.js';

export function isGmailConfigured(env?: Partial<EnvConfig>): boolean {
  return Boolean(env?.GOOGLE_CLIENT_ID && env?.GOOGLE_CLIENT_SECRET && env?.GOOGLE_REDIRECT_URI);
}

class OAuthHttpError extends Error {
  oauthError?: string;
  statusCode?: number;
  constructor(message: string, oauthError?: string, statusCode?: number) {
    super(message);
    this.oauthError = oauthError;
    this.statusCode = statusCode;
  }
}

export function createGmailOAuthClient(fetchImpl: typeof fetch = globalThis.fetch) {
  return {
    buildConsentUrl({ clientId, redirectUri, state }: { clientId: string; redirectUri: string; state: string }) {
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: GMAIL_OAUTH_SCOPES.join(' '),
        access_type: 'offline',
        prompt: 'consent',
        include_granted_scopes: 'true',
        state
      });
      return `${GOOGLE_AUTH_URL}?${params.toString()}`;
    },

    async exchangeCodeForTokens({
      code,
      clientId,
      clientSecret,
      redirectUri
    }: {
      code: string;
      clientId: string;
      clientSecret: string;
      redirectUri: string;
    }) {
      const body = new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code'
      });

      const response = await fetchImpl(GOOGLE_TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString()
      });

      const data: any = await response.json();
      if (!response.ok) {
        throw new OAuthHttpError(
          data.error_description || data.error || 'Failed to exchange OAuth code.',
          data.error,
          response.status
        );
      }
      return data;
    },

    async refreshAccessToken({
      refreshToken,
      clientId,
      clientSecret
    }: {
      refreshToken: string;
      clientId: string;
      clientSecret: string;
    }) {
      const body = new URLSearchParams({
        refresh_token: refreshToken,
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'refresh_token'
      });

      const response = await fetchImpl(GOOGLE_TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString()
      });

      const data: any = await response.json();
      if (!response.ok) {
        throw new OAuthHttpError(
          data.error_description || data.error || 'Failed to refresh Gmail token.',
          data.error,
          response.status
        );
      }
      return data;
    },

    async fetchUserProfile({ accessToken }: { accessToken: string }) {
      const response = await fetchImpl(GOOGLE_USERINFO_URL, {
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}` }
      });

      const data: any = await response.json();
      if (!response.ok) {
        throw new OAuthHttpError(
          data.error?.message || 'Failed to fetch Google user profile.',
          undefined,
          response.status
        );
      }
      return data;
    },

    async revokeToken({ token }: { token: string }) {
      const body = new URLSearchParams({ token });
      const response = await fetchImpl(GOOGLE_REVOKE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString()
      });
      return response.ok;
    }
  };
}
