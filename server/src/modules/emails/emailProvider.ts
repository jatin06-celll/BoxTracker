import nodemailer from 'nodemailer';
import { AppError } from '../../utils/AppError.js';
import type { DnsLookupFn } from '../../utils/ssrfGuard.js';
import type { EnvConfig } from '../../validators/env.validator.js';
import { ensureFreshGmailAccessToken } from '../gmail/gmail.service.js';

const GMAIL_SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

export interface ProviderMessagePayload {
  accountId: any;
  userId: string;
  fromEmail: string;
  fromName?: string;
  toEmail: string;
  toName?: string;
  subject: string;
  html: string;
  text?: string;
}

export interface ProviderDeps {
  fetchImpl?: typeof fetch;
  gmailOAuthClient?: any;
  dnsLookup?: DnsLookupFn;
  transportFactory?: typeof nodemailer.createTransport;
}

function formatAddress(email: string, name?: string): string {
  if (!name) return email;
  const safeName = name.replace(/["\r\n]/g, '').trim();
  return safeName ? `"${safeName}" <${email}>` : email;
}

async function buildRawMimeMessage({ from, to, subject, html, text }: { from: string; to: string; subject: string; html: string; text?: string }) {
  const composer = nodemailer.createTransport({
    streamTransport: true,
    newline: 'unix',
    buffer: true
  });

  const info = await composer.sendMail({
    from,
    to,
    subject,
    html,
    text: text || undefined
  });

  return info.message;
}

/**
 * Sends a single email message via Gmail REST API using an OAuth 2.0 access token.
 */
async function sendViaGmail(
  { accountId, userId, fromEmail, fromName, toEmail, toName, subject, html, text }: ProviderMessagePayload,
  env: EnvConfig,
  deps: ProviderDeps = {}
) {
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const { accessToken } = await ensureFreshGmailAccessToken(accountId, userId, env, {
    oauthClient: deps.gmailOAuthClient
  });

  const rawBuffer = await buildRawMimeMessage({
    from: formatAddress(fromEmail, fromName),
    to: formatAddress(toEmail, toName),
    subject,
    html,
    text
  });

  const response = await fetchImpl(GMAIL_SEND_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      raw: rawBuffer.toString('base64url')
    })
  });

  const data: any = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new AppError(
      data?.error?.message || `Gmail API send failed with status ${response.status}`,
      502,
      'GMAIL_SEND_FAILED'
    );
  }

  return {
    providerMessageId: data.id || null
  };
}

/**
 * Unified provider abstraction for sending an email via Gmail.
 */
export async function sendThroughProvider(
  provider: string,
  messagePayload: ProviderMessagePayload,
  env: EnvConfig,
  deps: ProviderDeps = {}
) {
  if (provider === 'gmail') {
    return sendViaGmail(messagePayload, env, deps);
  }
  throw new AppError(`Unsupported email provider: ${provider}`, 400, 'INVALID_PROVIDER');
}
