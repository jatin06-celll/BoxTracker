import crypto from 'node:crypto';
import { ConnectedAccount, Email, Recipient, TrackingEvent } from '../../models/index.js';
import { AppError } from '../../utils/AppError.js';
import { findOwnedById, findOwnedMany } from '../../utils/tenantScope.js';
import { injectTrackingIntoHtml, prepareTrackedLinks } from '../tracking/tracking.service.js';
import { sendThroughProvider } from './emailProvider.js';

/**
 * Strips script tags and inline event handlers as a basic HTML safety measure.
 */
function sanitizeEmailHtml(html) {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '');
}

/**
 * Deduplicates recipients by lowercase email address while preserving order.
 */
function deduplicateRecipients(recipients) {
  const seen = new Set();
  const unique = [];
  for (const r of recipients) {
    const email = r.email.trim().toLowerCase();
    if (!seen.has(email)) {
      seen.add(email);
      unique.push({ email, name: (r.name || '').trim() });
    }
  }
  return unique;
}

/**
 * Lists all active connected sender accounts (Gmail + SMTP) for the composer.
 */
export async function listAvailableSenders(userId) {
  const accounts = await findOwnedMany(
    ConnectedAccount,
    userId,
    { status: 'connected' },
    { sort: { provider: 1, emailAddress: 1 } }
  );
  return accounts.map((acc) => acc.toJSON());
}

/**
 * Sends an email to one or more recipients through an owned connected account,
 * with idempotency protection and per-recipient delivery status tracking.
 */
export async function sendEmail(userId, payload, env, deps = {}) {
  const {
    connectedAccountId,
    recipients: rawRecipients,
    subject,
    bodyHtml,
    bodyText = '',
    trackingEnabled = true,
    idempotencyKey = null
  } = payload;

  // 1. Idempotency check
  if (idempotencyKey) {
    const existingEmail = await Email.findOne({ userId, idempotencyKey });
    if (existingEmail) {
      if (existingEmail.status === 'queued') {
        throw new AppError(
          'An email send with this idempotency key is already in progress.',
          409,
          'IDEMPOTENCY_IN_FLIGHT'
        );
      }
      const existingRecipients = await Recipient.find({
        userId,
        emailId: existingEmail._id
      }).sort({ createdAt: 1 });

      return {
        email: existingEmail.toJSON(),
        recipients: existingRecipients.map((r) => r.toJSON()),
        idempotentReplay: true
      };
    }
  }

  // 2. Verify owned connected account is active
  const account = await findOwnedById(ConnectedAccount, connectedAccountId, userId, {
    label: 'ConnectedAccount'
  });

  if (account.status !== 'connected') {
    throw new AppError(
      `Sender account (${account.emailAddress}) is not connected (status: ${account.status}).`,
      400,
      'SENDER_ACCOUNT_UNAVAILABLE'
    );
  }

  const uniqueRecipients = deduplicateRecipients(rawRecipients);
  const safeHtml = sanitizeEmailHtml(bodyHtml);

  let trackedLinks = [];
  let linkIdByUrl = new Map();
  if (trackingEnabled) {
    const prepared = await prepareTrackedLinks(safeHtml, { dnsLookup: deps.dnsLookup });
    trackedLinks = prepared.trackedLinks;
    linkIdByUrl = prepared.linkIdByUrl;
  }

  // 3. Create Email record in 'queued' state (guards concurrent idempotent retries)
  let emailDoc;
  try {
    emailDoc = await Email.create({
      userId,
      connectedAccountId: account._id,
      provider: account.provider,
      subject,
      bodyHtml: safeHtml,
      bodyText,
      status: 'queued',
      trackingEnabled,
      trackedLinks,
      idempotencyKey: idempotencyKey || null
    });
  } catch (err) {
    if (err?.code === 11000 && idempotencyKey) {
      throw new AppError(
        'An email send with this idempotency key is already in progress.',
        409,
        'IDEMPOTENCY_IN_FLIGHT'
      );
    }
    throw err;
  }

  // 4. Create Recipient records with unique openTokens
  const recipientDocs = await Recipient.insertMany(
    uniqueRecipients.map((r) => ({
      userId,
      emailId: emailDoc._id,
      recipientEmail: r.email,
      recipientName: r.name,
      openToken: crypto.randomBytes(24).toString('hex'),
      deliveryStatus: 'pending'
    }))
  );

  // 5. Deliver per-recipient through shared provider abstraction
  let sentCount = 0;
  let failedCount = 0;
  let firstMessageId = null;
  let lastErrorMessage = null;

  for (const recipientDoc of recipientDocs) {
    try {
      const outboundHtml = trackingEnabled
        ? injectTrackingIntoHtml(safeHtml, {
            trackingBaseUrl: env.TRACKING_BASE_URL || 'http://localhost:5000',
            openToken: recipientDoc.openToken,
            linkIdByUrl
          })
        : safeHtml;

      const result = await sendThroughProvider(
        account.provider,
        {
          accountId: account._id,
          userId,
          fromEmail: account.emailAddress,
          fromName: account.displayName,
          toEmail: recipientDoc.recipientEmail,
          toName: recipientDoc.recipientName,
          subject,
          html: outboundHtml,
          text: bodyText
        },
        env,
        deps
      );

      recipientDoc.deliveryStatus = 'sent';
      recipientDoc.sentAt = new Date();
      recipientDoc.deliveryError = null;
      await recipientDoc.save();

      sentCount += 1;
      if (!firstMessageId && result?.providerMessageId) {
        firstMessageId = result.providerMessageId;
      }
    } catch (err) {
      failedCount += 1;
      lastErrorMessage = err?.message?.slice(0, 500) || 'Delivery failed.';
      recipientDoc.deliveryStatus = 'failed';
      recipientDoc.deliveryError = lastErrorMessage;
      await recipientDoc.save();
    }
  }

  // 6. Finalize Email status accurately
  if (sentCount === recipientDocs.length) {
    emailDoc.status = 'sent';
    emailDoc.sentAt = new Date();
  } else if (sentCount > 0) {
    emailDoc.status = 'partial_failure';
    emailDoc.sentAt = new Date();
    emailDoc.errorMessage = `${failedCount} of ${recipientDocs.length} recipients failed: ${lastErrorMessage}`;
  } else {
    emailDoc.status = 'failed';
    emailDoc.errorMessage = lastErrorMessage || 'All recipient deliveries failed.';
  }

  emailDoc.providerMessageId = firstMessageId;
  await emailDoc.save();

  return {
    email: emailDoc.toJSON(),
    recipients: recipientDocs.map((r) => r.toJSON()),
    idempotentReplay: false
  };
}

/**
 * Lists paginated email history owned by the authenticated user with recipient delivery counts.
 */
export async function listEmailHistory(userId, { page = 1, limit = 20, status, search } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const filter = {};
  if (status && ['draft', 'queued', 'sent', 'partial_failure', 'failed'].includes(status)) {
    filter.status = status;
  }
  if (search && typeof search === 'string' && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.subject = { $regex: escaped, $options: 'i' };
  }

  const [emails, total] = await Promise.all([
    findOwnedMany(Email, userId, filter, { sort: { createdAt: -1 }, limit: safeLimit, skip }),
    Email.countDocuments({ ...filter, userId })
  ]);

  const emailIds = emails.map((e) => e._id);
  const [recipientSummaries, trackingSummaries] = emailIds.length
    ? await Promise.all([
        Recipient.aggregate([
          { $match: { userId: emails[0].userId, emailId: { $in: emailIds } } },
          {
            $group: {
              _id: '$emailId',
              totalRecipients: { $sum: 1 },
              sentCount: {
                $sum: { $cond: [{ $eq: ['$deliveryStatus', 'sent'] }, 1, 0] }
              },
              failedCount: {
                $sum: { $cond: [{ $eq: ['$deliveryStatus', 'failed'] }, 1, 0] }
              },
              recipientEmails: { $push: '$recipientEmail' }
            }
          }
        ]),
        TrackingEvent.aggregate([
          { $match: { userId: emails[0].userId, emailId: { $in: emailIds } } },
          {
            $group: {
              _id: '$emailId',
              openCount: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ['$eventType', 'open'] },
                        { $ne: ['$classification', 'bot_or_scanner'] }
                      ]
                    },
                    1,
                    0
                  ]
                }
              },
              totalOpenHits: {
                $sum: { $cond: [{ $eq: ['$eventType', 'open'] }, 1, 0] }
              },
              clickCount: {
                $sum: { $cond: [{ $eq: ['$eventType', 'click'] }, 1, 0] }
              },
              lastOpenedAt: {
                $max: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ['$eventType', 'open'] },
                        { $ne: ['$classification', 'bot_or_scanner'] }
                      ]
                    },
                    '$occurredAt',
                    null
                  ]
                }
              }
            }
          }
        ])
      ])
    : [[], []];

  const summaryMap = new Map(recipientSummaries.map((s) => [String(s._id), s]));
  const trackingMap = new Map(trackingSummaries.map((t) => [String(t._id), t]));

  const items = emails.map((emailDoc) => {
    const json = emailDoc.toJSON();
    const summary = summaryMap.get(json.id);
    const tracking = trackingMap.get(json.id);
    return {
      ...json,
      recipientSummary: summary
        ? {
            totalRecipients: summary.totalRecipients,
            sentCount: summary.sentCount,
            failedCount: summary.failedCount,
            recipientEmails: summary.recipientEmails
          }
        : {
            totalRecipients: 0,
            sentCount: 0,
            failedCount: 0,
            recipientEmails: []
          },
      trackingSummary: tracking
        ? {
            openCount: tracking.openCount,
            totalOpenHits: tracking.totalOpenHits,
            clickCount: tracking.clickCount,
            lastOpenedAt: tracking.lastOpenedAt || null
          }
        : {
            openCount: 0,
            totalOpenHits: 0,
            clickCount: 0,
            lastOpenedAt: null
          }
    };
  });

  return {
    items,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit))
    }
  };
}

/**
 * Retrieves a single owned email and its recipient delivery records.
 */
export async function getEmailDetail(emailId, userId) {
  const email = await findOwnedById(Email, emailId, userId, { label: 'Email' });
  const recipients = await findOwnedMany(
    Recipient,
    userId,
    { emailId: email._id },
    { sort: { createdAt: 1 }, limit: 100 }
  );

  return {
    email: email.toJSON(),
    recipients: recipients.map((r) => r.toJSON())
  };
}
