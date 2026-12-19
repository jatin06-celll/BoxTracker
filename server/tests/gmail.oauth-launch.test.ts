import express from 'express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { describe, it, expect } from 'vitest';
import {
  buildGmailLaunchUrl,
  createGmailConnectSession,
  GMAIL_STATE_COOKIE,
  verifyGmailOAuthLaunchToken
} from '../src/modules/gmail/gmail.service.js';
import { gmailCallback, startGmailOAuth } from '../src/controllers/gmail.controller.js';

const mockEnv = {
  NODE_ENV: 'production',
  FRONTEND_URL: 'https://app.example.com',
  TRACKING_BASE_URL: 'https://api.example.com',
  JWT_ACCESS_SECRET: 'test-secret-key-at-least-32-chars-long',
  GOOGLE_CLIENT_ID: 'test-client-id',
  GOOGLE_CLIENT_SECRET: 'test-client-secret',
  GOOGLE_REDIRECT_URI: 'https://api.example.com/api/v1/integrations/gmail/callback'
} as any;

const mockOAuthClient = {
  buildConsentUrl: ({ state }: { state: string }) =>
    `https://accounts.google.com/o/oauth2/v2/auth?state=${encodeURIComponent(state)}`
};

describe('Gmail OAuth first-party launch flow', () => {
  it('builds a launchUrl on the GOOGLE_REDIRECT_URI origin and verifies its token', () => {
    const launchUrl = buildGmailLaunchUrl('user-123', mockEnv);
    const parsed = new URL(launchUrl);

    expect(parsed.origin).toBe('https://api.example.com');
    expect(parsed.pathname).toBe('/api/v1/integrations/gmail/start');

    const token = parsed.searchParams.get('token') || '';
    expect(verifyGmailOAuthLaunchToken(token, mockEnv)).toBe('user-123');
  });

  it('rejects missing or tampered launch tokens with OAUTH_STATE_INVALID', () => {
    expect(() => verifyGmailOAuthLaunchToken('', mockEnv)).toThrowError(/Missing OAuth launch token/);
    expect(() => verifyGmailOAuthLaunchToken('not-a-jwt', mockEnv)).toThrowError(
      /Invalid or expired OAuth launch token/
    );
  });

  it('sets first-party bt_gmail_oauth_state cookie on /start and redirects to Google', async () => {
    const app = express();
    app.use(cookieParser());
    app.locals.env = mockEnv;
    app.locals.gmailOAuthClient = mockOAuthClient;
    app.get('/api/v1/integrations/gmail/start', startGmailOAuth);
    app.get('/api/v1/integrations/gmail/callback', gmailCallback);

    const launchUrl = buildGmailLaunchUrl('user-123', mockEnv);
    const parsed = new URL(launchUrl);

    const res = await request(app).get(`${parsed.pathname}${parsed.search}`);

    expect(res.status).toBe(302);
    expect(res.headers.location).toContain('https://accounts.google.com/o/oauth2/v2/auth?state=');

    const setCookies = res.headers['set-cookie'] as unknown as string[];
    expect(Array.isArray(setCookies)).toBe(true);
    expect(setCookies.some((c) => c.startsWith(`${GMAIL_STATE_COOKIE}=`) && c.includes('SameSite=Lax'))).toBe(
      true
    );
  });

  it('redirects to frontend error banner when /start receives an invalid token', async () => {
    const app = express();
    app.locals.env = mockEnv;
    app.locals.gmailOAuthClient = mockOAuthClient;
    app.get('/api/v1/integrations/gmail/start', startGmailOAuth);

    const res = await request(app).get('/api/v1/integrations/gmail/start?token=bad-token');

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('https://app.example.com/?gmail=error&reason=OAUTH_STATE_INVALID');
  });

  it('creates a valid connect session', () => {
    const session = createGmailConnectSession('user-123', mockEnv, mockOAuthClient);
    expect(session.authUrl).toContain('https://accounts.google.com/o/oauth2/v2/auth');
    expect(session.nonce).toHaveLength(48);
  });
});
