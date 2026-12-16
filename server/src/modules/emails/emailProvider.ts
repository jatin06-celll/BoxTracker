import nodemailer from 'nodemailer';
import { AppError } from '../../utils/AppError.js';
import { assertSafeExternalHost, type DnsLookupFn } from '../../utils/ssrfGuard.js';
import type { EnvConfig } from '../../validators/env.validator.js';
import { ensureFreshGmailAccessToken } from '../gmail/gmail.service.js';
import { getDecryptedSmtpConfig } from '../smtp/smtp.service.js';

const GMAIL_SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';
const SMTP_SEND_TIMEOUT_MS = 10000;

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
 * Sends a single email message via custom SMTP (Nodemailer) with SSRF check and delivery verification.
 */
async function sendViaSmtp(
  { accountId, userId, fromEmail, fromName, toEmail, toName, subject, html, text }: ProviderMessagePayload,
  env: EnvConfig,
  deps: ProviderDeps = {}
) {
  const { smtpConfig, password } = await getDecryptedSmtpConfig(accountId, userId, env);
  const safeHost = await assertSafeExternalHost(smtpConfig.host, { dnsLookup: deps.dnsLookup });

  const transportFactory = deps.transportFactory || nodemailer.createTransport;
  const transporter = transportFactory({
    host: safeHost,
    port: smtpConfig.port,
    secure: smtpConfig.secure,
    auth: {
      user: smtpConfig.username,
      pass: password
    },
    connectionTimeout: SMTP_SEND_TIMEOUT_MS,
    greetingTimeout: SMTP_SEND_TIMEOUT_MS,
    socketTimeout: SMTP_SEND_TIMEOUT_MS
  });

  try {
    const info = await transporter.sendMail({
      from: formatAddress(fromEmail, fromName),
      to: formatAddress(toEmail, toName),
      subject,
      html,
      text: text || undefined
    });

    const rejected = Array.isArray(info?.rejected) ? info.rejected : [];
    const accepted = Array.isArray(info?.accepted) ? info.accepted : [];

    if (rejected.length > 0 || accepted.length === 0) {
      throw new AppError(
        `SMTP server rejected recipient: ${rejected.join(', ') || toEmail}`,
        502,
        'SMTP_RECIPIENT_REJECTED'
      );
    }

    return {
      providerMessageId: info.messageId || null
    };
  } finally {
    if (typeof transporter.close === 'function') {
      transporter.close();
    }
  }
}

/**
 * Unified provider abstraction for sending an email via Gmail or Custom SMTP.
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
  if (provider === 'smtp') {
    return sendViaSmtp(messagePayload, env, deps);
  }
  throw new AppError(`Unsupported email provider: ${provider}`, 400, 'INVALID_PROVIDER');
}
