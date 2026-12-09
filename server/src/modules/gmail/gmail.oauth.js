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
export function isGmailConfigured(env) {
  return Boolean(env?.GOOGLE_CLIENT_ID && env?.GOOGLE_CLIENT_SECRET && env?.GOOGLE_REDIRECT_URI);
}

/**
 * Creates a Google OAuth 2.0 HTTP adapter with injectable fetch for testing.
 * @param {typeof fetch} [fetchImpl=globalThis.fetch]
 */
export function createGmailOAuthClient(fetchImpl = globalThis.fetch) {
  return {
    buildConsentUrl({ clientId, redirectUri, state }) {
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

    async exchangeCodeForTokens({ code, clientId, clientSecret, redirectUri }) {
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

      const data = await response.json();
      if (!response.ok) {
        const err = new Error(data.error_description || data.error || 'Failed to exchange OAuth code.');
        err.oauthError = data.error;
        err.statusCode = response.status;
        throw err;
      }
      return data;
    },

    async refreshAccessToken({ refreshToken, clientId, clientSecret }) {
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

      const data = await response.json();
      if (!response.ok) {
        const err = new Error(data.error_description || data.error || 'Failed to refresh Gmail token.');
        err.oauthError = data.error;
        err.statusCode = response.status;
        throw err;
      }
      return data;
    },

    async fetchUserProfile({ accessToken }) {
      const response = await fetchImpl(GOOGLE_USERINFO_URL, {
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}` }
      });

      const data = await response.json();
      if (!response.ok) {
        const err = new Error(data.error?.message || 'Failed to fetch Google user profile.');
        err.statusCode = response.status;
        throw err;
      }
      return data;
    },

    async revokeToken({ token }) {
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
