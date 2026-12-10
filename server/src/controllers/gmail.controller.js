import { resolveCookieSameSite } from '../utils/authTokens.js';
import { isGmailConfigured } from '../modules/gmail/gmail.oauth.js';
import {
  createGmailConnectSession,
  disconnectGmailAccount,
  ensureFreshGmailAccessToken,
  GMAIL_STATE_COOKIE,
  handleGmailOAuthCallback,
  listGmailAccounts
} from '../modules/gmail/gmail.service.js';

export function getGmailConfigStatus(req, res) {
  const env = req.app.locals.env;
  res.status(200).json({
    success: true,
    data: {
      configured: isGmailConfigured(env)
    }
  });
}

export function connectGmail(req, res, next) {
  try {
    const env = req.app.locals.env;
    const oauthClient = req.app.locals.gmailOAuthClient;
    const { authUrl, nonce } = createGmailConnectSession(req.user.id, env, oauthClient);

    res.cookie(GMAIL_STATE_COOKIE, nonce, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: resolveCookieSameSite(env),
      path: '/api/v1/integrations/gmail/callback',
      maxAge: 10 * 60 * 1000
    });

    res.status(200).json({
      success: true,
      data: { authUrl }
    });
  } catch (err) {
    next(err);
  }
}

export async function gmailCallback(req, res) {
  const env = req.app.locals.env;
  const oauthClient = req.app.locals.gmailOAuthClient;
  const cookieNonce = req.cookies?.[GMAIL_STATE_COOKIE];

  res.clearCookie(GMAIL_STATE_COOKIE, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: resolveCookieSameSite(env),
    path: '/api/v1/integrations/gmail/callback'
  });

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

    const redirectUrl = `${env.FRONTEND_URL}/accounts?gmail=connected&email=${encodeURIComponent(
      account.emailAddress
    )}`;
    res.redirect(302, redirectUrl);
  } catch (err) {
    const reason = encodeURIComponent(err.code || 'OAUTH_FAILED');
    res.redirect(302, `${env.FRONTEND_URL}/accounts?gmail=error&reason=${reason}`);
  }
}

export async function getGmailAccounts(req, res, next) {
  try {
    const accounts = await listGmailAccounts(req.user.id);
    res.status(200).json({
      success: true,
      data: { accounts }
    });
  } catch (err) {
    next(err);
  }
}

export async function refreshGmailAccount(req, res, next) {
  try {
    const env = req.app.locals.env;
    const oauthClient = req.app.locals.gmailOAuthClient;
    const result = await ensureFreshGmailAccessToken(req.params.id, req.user.id, env, {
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

export async function disconnectGmail(req, res, next) {
  try {
    const env = req.app.locals.env;
    const oauthClient = req.app.locals.gmailOAuthClient;
    const account = await disconnectGmailAccount(req.params.id, req.user.id, env, oauthClient);

    res.status(200).json({
      success: true,
      data: { account }
    });
  } catch (err) {
    next(err);
  }
}
