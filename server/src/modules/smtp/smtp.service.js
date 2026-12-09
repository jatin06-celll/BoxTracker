import nodemailer from 'nodemailer';
import { ConnectedAccount } from '../../models/index.js';
import { AppError } from '../../utils/AppError.js';
import { decryptJson, encryptJson } from '../../utils/crypto.js';
import { assertSafeExternalHost } from '../../utils/ssrfGuard.js';
import { findOwnedById, findOwnedMany } from '../../utils/tenantScope.js';

const SMTP_TIMEOUT_MS = 8000;

/**
 * Verifies an SMTP connection after SSRF validation.
 */
export async function verifySmtpCredentials(
  { host, port, secure, username, password },
  { transportFactory = nodemailer.createTransport, dnsLookup } = {}
) {
  const safeHost = await assertSafeExternalHost(host, { dnsLookup });

  const transporter = transportFactory({
    host: safeHost,
    port,
    secure,
    auth: {
      user: username,
      pass: password
    },
    connectionTimeout: SMTP_TIMEOUT_MS,
    greetingTimeout: SMTP_TIMEOUT_MS,
    socketTimeout: SMTP_TIMEOUT_MS
  });

  try {
    await transporter.verify();
  } catch (err) {
    throw new AppError(
      `SMTP connection verification failed: ${err?.message || 'Unable to connect to SMTP server.'}`,
      400,
      'SMTP_VERIFICATION_FAILED'
    );
  } finally {
    if (typeof transporter.close === 'function') {
      transporter.close();
    }
  }

  return { safeHost };
}

/**
 * Lists all SMTP connected accounts owned by the authenticated user.
 */
export async function listSmtpAccounts(userId) {
  const accounts = await findOwnedMany(
    ConnectedAccount,
    userId,
    { provider: 'smtp' },
    { sort: { updatedAt: -1 } }
  );
  return accounts.map((acc) => acc.toJSON());
}

/**
 * Creates (or reconnects) a verified SMTP account with AES-256-GCM encrypted password.
 */
export async function createSmtpAccount(userId, payload, env, deps = {}) {
  const { emailAddress, displayName, host, port, secure, username, password } = payload;

  const existing = await ConnectedAccount.findOne({
    userId,
    provider: 'smtp',
    emailAddress
  });
  if (existing && existing.status !== 'disconnected') {
    throw new AppError(
      'An SMTP account with this email address is already connected.',
      409,
      'ACCOUNT_ALREADY_EXISTS'
    );
  }

  const { safeHost } = await verifySmtpCredentials(
    { host, port, secure, username, password },
    deps
  );

  const encryptedCredentials = encryptJson({ password }, env.CREDENTIAL_ENCRYPTION_KEY);

  const account = await ConnectedAccount.findOneAndUpdate(
    { userId, provider: 'smtp', emailAddress },
    {
      $set: {
        displayName: displayName || '',
        status: 'connected',
        smtpConfig: {
          host: safeHost,
          port,
          secure,
          username
        },
        encryptedCredentials,
        lastVerifiedAt: new Date(),
        lastError: null
      }
    },
    { upsert: true, new: true, runValidators: true }
  );

  return account.toJSON();
}

/**
 * Updates an owned SMTP account and re-verifies the connection.
 */
export async function updateSmtpAccount(accountId, userId, payload, env, deps = {}) {
  const account = await findOwnedById(ConnectedAccount, accountId, userId, {
    select: '+encryptedCredentials',
    label: 'ConnectedAccount'
  });

  if (account.provider !== 'smtp') {
    throw new AppError('Account is not an SMTP integration.', 400, 'INVALID_PROVIDER');
  }

  let password = payload.password;
  if (!password) {
    if (!account.encryptedCredentials) {
      throw new AppError(
        'SMTP password is required to reconnect this account.',
        400,
        'SMTP_PASSWORD_REQUIRED'
      );
    }
    const decrypted = decryptJson(account.encryptedCredentials, env.CREDENTIAL_ENCRYPTION_KEY);
    password = decrypted.password;
  }

  const nextConfig = {
    host: payload.host ?? account.smtpConfig.host,
    port: payload.port ?? account.smtpConfig.port,
    secure: payload.secure ?? account.smtpConfig.secure,
    username: payload.username ?? account.smtpConfig.username
  };

  const { safeHost } = await verifySmtpCredentials({ ...nextConfig, password }, deps);

  account.displayName = payload.displayName ?? account.displayName;
  account.smtpConfig = { ...nextConfig, host: safeHost };
  account.encryptedCredentials = encryptJson({ password }, env.CREDENTIAL_ENCRYPTION_KEY);
  account.status = 'connected';
  account.lastVerifiedAt = new Date();
  account.lastError = null;
  await account.save();

  return account.toJSON();
}

/**
 * Re-verifies an existing owned SMTP account using stored encrypted credentials.
 */
export async function verifyStoredSmtpAccount(accountId, userId, env, deps = {}) {
  const account = await findOwnedById(ConnectedAccount, accountId, userId, {
    select: '+encryptedCredentials',
    label: 'ConnectedAccount'
  });

  if (account.provider !== 'smtp') {
    throw new AppError('Account is not an SMTP integration.', 400, 'INVALID_PROVIDER');
  }

  if (account.status === 'disconnected' || !account.encryptedCredentials) {
    throw new AppError('SMTP account is disconnected.', 400, 'ACCOUNT_DISCONNECTED');
  }

  const { password } = decryptJson(account.encryptedCredentials, env.CREDENTIAL_ENCRYPTION_KEY);

  try {
    await verifySmtpCredentials({ ...account.smtpConfig.toObject(), password }, deps);
    account.status = 'connected';
    account.lastVerifiedAt = new Date();
    account.lastError = null;
    await account.save();
    return account.toJSON();
  } catch (err) {
    account.status = 'error';
    account.lastError = err.message?.slice(0, 500) || 'Verification failed.';
    await account.save();
    throw err;
  }
}

/**
 * Disconnects an owned SMTP account and wipes encrypted credentials.
 */
export async function disconnectSmtpAccount(accountId, userId) {
  const account = await findOwnedById(ConnectedAccount, accountId, userId, {
    label: 'ConnectedAccount'
  });

  if (account.provider !== 'smtp') {
    throw new AppError('Account is not an SMTP integration.', 400, 'INVALID_PROVIDER');
  }

  account.encryptedCredentials = null;
  account.status = 'disconnected';
  account.lastError = null;
  await account.save();

  return account.toJSON();
}

/**
 * Decrypts and returns SMTP config + password for internal sending (Phase 07).
 */
export async function getDecryptedSmtpConfig(accountId, userId, env) {
  const account = await findOwnedById(ConnectedAccount, accountId, userId, {
    select: '+encryptedCredentials',
    label: 'ConnectedAccount'
  });

  if (account.provider !== 'smtp') {
    throw new AppError('Account is not an SMTP integration.', 400, 'INVALID_PROVIDER');
  }
  if (account.status === 'disconnected' || !account.encryptedCredentials) {
    throw new AppError('SMTP account is disconnected.', 400, 'ACCOUNT_DISCONNECTED');
  }

  const { password } = decryptJson(account.encryptedCredentials, env.CREDENTIAL_ENCRYPTION_KEY);
  return {
    account: account.toJSON(),
    smtpConfig: account.smtpConfig.toObject(),
    password
  };
}
