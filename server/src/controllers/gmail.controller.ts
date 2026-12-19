import type { NextFunction, Request, Response } from 'express';
import { resolveCookieSameSite } from '../utils/authTokens.js';
import { isGmailConfigured } from '../modules/gmail/gmail.oauth.js';
import {
  buildGmailLaunchUrl,
  createGmailConnectSession,
  disconnectGmailAccount,
  ensureFreshGmailAccessToken,
  GMAIL_STATE_COOKIE,
  handleGmailOAuthCallback,
  listGmailAccounts,
  verifyGmailOAuthLaunchToken
} from '../modules/gmail/gmail.service.js';

function gmailStateCookieOptions(env: any, sameSite: 'lax' | 'none') {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite,
    path: '/api/v1/integrations/gmail/callback'
  };
}

export function getGmailConfigStatus(req: Request, res: Response) {
  const env = req.app.locals.env;
  res.status(200).json({
    success: true,
    data: {
      configured: isGmailConfigured(env)
    }
  });
}

export function connectGmail(req: Request, res: Response, next: NextFunction) {
  try {
    const env = req.app.locals.env;
    const oauthClient = req.app.locals.gmailOAuthClient;
    const { authUrl, nonce } = createGmailConnectSession(req.user!.id, env, oauthClient);
    const launchUrl = buildGmailLaunchUrl(req.user!.id, env);

    res.cookie(GMAIL_STATE_COOKIE, nonce, {
      ...gmailStateCookieOptions(env, resolveCookieSameSite(env)),
      maxAge: 10 * 60 * 1000
    });

    res.status(200).json({
      success: true,
      data: { authUrl, launchUrl }
    });
  } catch (err) {
    next(err);
  }
}

export function startGmailOAuth(req: Request, res: Response) {
  const env = req.app.locals.env;
  const oauthClient = req.app.locals.gmailOAuthClient;

  try {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    const userId = verifyGmailOAuthLaunchToken(token, env);
    const { authUrl, nonce } = createGmailConnectSession(userId, env, oauthClient);

    res.cookie(GMAIL_STATE_COOKIE, nonce, {
      ...gmailStateCookieOptions(env, 'lax'),
      maxAge: 10 * 60 * 1000
    });

    res.redirect(302, authUrl);
  } catch (err: any) {
    const reason = encodeURIComponent(err.code || 'OAUTH_FAILED');
    res.redirect(302, `${env.FRONTEND_URL}/?gmail=error&reason=${reason}`);
  }
}

export async function gmailCallback(req: Request, res: Response) {
  const env = req.app.locals.env;
  const oauthClient = req.app.locals.gmailOAuthClient;
  const cookieNonce = req.cookies?.[GMAIL_STATE_COOKIE];

  res.clearCookie(GMAIL_STATE_COOKIE, gmailStateCookieOptions(env, resolveCookieSameSite(env)));

  try {
    const account = await handleGmailOAuthCallback(
      {
        code: typeof req.query.code === 'string' ? req.query.code : '',
        state: typeof req.query.state === 'string' ? req.query.state : '',
        oauthError: typeof req.query.error === 'string' ? req.query.error : '',
        cookieNonce
      },
      env,
      oauthClient
    );

    const redirectUrl = `${env.FRONTEND_URL}/?gmail=connected&email=${encodeURIComponent(
      account.emailAddress
    )}`;
    res.redirect(302, redirectUrl);
  } catch (err: any) {
    const reason = encodeURIComponent(err.code || 'OAUTH_FAILED');
    res.redirect(302, `${env.FRONTEND_URL}/?gmail=error&reason=${reason}`);
  }
}

export async function getGmailAccounts(req: Request, res: Response, next: NextFunction) {
  try {
    const accounts = await listGmailAccounts(req.user!.id);
    res.status(200).json({
      success: true,
      data: { accounts }
    });
  } catch (err) {
    next(err);
  }
}

export async function refreshGmailAccount(req: Request, res: Response, next: NextFunction) {
  try {
    const env = req.app.locals.env;
    const oauthClient = req.app.locals.gmailOAuthClient;
    const result = await ensureFreshGmailAccessToken(String(req.params.id), req.user!.id, env, {
      forceRefresh: true,
      oauthClient
    });

    res.status(200).json({
      success: true,
      data: {
        account: result.account,
        refreshed: result.refreshed
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function disconnectGmail(req: Request, res: Response, next: NextFunction) {
  try {
    const env = req.app.locals.env;
    const oauthClient = req.app.locals.gmailOAuthClient;
    const account = await disconnectGmailAccount(String(req.params.id), req.user!.id, env, oauthClient);

    res.status(200).json({
      success: true,
      data: { account }
    });
  } catch (err) {
    next(err);
  }
}
