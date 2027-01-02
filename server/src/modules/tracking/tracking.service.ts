import crypto from 'node:crypto';
import { Email, Recipient, TrackingEvent } from '../../models/index.js';
import { AppError } from '../../utils/AppError.js';
import { hashIp } from '../../utils/authTokens.js';
import type { DnsLookupFn } from '../../utils/ssrfGuard.js';
import { findOwnedById } from '../../utils/tenantScope.js';
import { validateSafeRedirectUrl } from '../../utils/urlValidator.js';
import { classifyTrackingRequest } from './trackingClassifier.js';

export const TRANSPARENT_GIF_BUFFER = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  'base64'
);

export async function prepareTrackedLinks(html: string, { dnsLookup }: { dnsLookup?: DnsLookupFn } = {}) {
  const hrefRegex = /<a\b([^>]*?)\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')([^>]*)>/gi;
  const linkIdByUrl = new Map();
  const trackedLinks = [];

  const matches = [...html.matchAll(hrefRegex)];
  for (const match of matches) {
    const rawHref = (match[2] ?? match[3] ?? '').trim();
    if (!rawHref || rawHref.startsWith('#') || /^(mailto|tel):/i.test(rawHref)) {
      continue;
    }

    const safeUrl = await validateSafeRedirectUrl(rawHref, { dnsLookup });
    if (!linkIdByUrl.has(safeUrl)) {
      const linkId = `lnk_${crypto.randomBytes(6).toString('hex')}`;
      linkIdByUrl.set(safeUrl, linkId);
      trackedLinks.push({ linkId, destinationUrl: safeUrl });
    }
  }

  return { trackedLinks, linkIdByUrl };
}

/**
 * Rewrites safe `<a href="...">` links to click-tracking redirect URLs and/or appends the 1x1 open pixel.
 */
export function injectTrackingIntoHtml(
  html: string,
  {
    trackingBaseUrl,
    openToken,
    linkIdByUrl,
    trackOpens = true,
    trackClicks = true
  }: {
    trackingBaseUrl: string;
    openToken: string;
    linkIdByUrl: Map<string, string>;
    trackOpens?: boolean;
    trackClicks?: boolean;
  }
): string {
  const baseUrl = trackingBaseUrl.replace(/\/+$/, '');
  const hrefRegex = /<a\b([^>]*?)\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')([^>]*)>/gi;

  const rewrittenHtml = trackClicks
    ? html.replace(hrefRegex, (fullMatch, before, dblHref, sglHref, after) => {
        const rawHref = (dblHref ?? sglHref ?? '').trim();
        if (!rawHref || rawHref.startsWith('#') || /^(mailto|tel):/i.test(rawHref)) {
          return fullMatch;
        }
        try {
          const normalized = new URL(rawHref).toString();
          const linkId = linkIdByUrl.get(normalized);
          if (!linkId) return fullMatch;
          const clickUrl = `${baseUrl}/t/c/${encodeURIComponent(openToken)}/${encodeURIComponent(linkId)}`;
          return `<a${before}href="${clickUrl}"${after}>`;
        } catch {
          return fullMatch;
        }
      })
    : html;

  if (!trackOpens) {
    return rewrittenHtml;
  }

  const pixelUrl = `${baseUrl}/t/o/${encodeURIComponent(openToken)}`;
  const pixelTag = `<img src="${pixelUrl}" alt="" width="1" height="1" style="display:none;width:1px;height:1px;border:0;" />`;

  if (/<\/body>/i.test(rewrittenHtml)) {
    return rewrittenHtml.replace(/<\/body>/i, `${pixelTag}</body>`);
  }
  return `${rewrittenHtml}${pixelTag}`;
}

/**
 * Records an open tracking pixel hit for a valid recipient openToken.
 */
export async function recordOpenEvent({
  openToken,
  userAgent,
  referer,
  ip,
  method
}: {
  openToken?: string;
  userAgent?: string;
  referer?: string;
  ip?: string;
  method?: string;
}) {
  if (!openToken) return null;

  const recipient = await Recipient.findOne({ openToken });
  if (!recipient) return null;

  const occurredAt = new Date();
  const { classification, reason } = classifyTrackingRequest({
    userAgent,
    method,
    eventType: 'open',
    sentAt: recipient.sentAt,
    occurredAt
  });

  const event = await TrackingEvent.create({
    userId: recipient.userId,
    emailId: recipient.emailId,
    recipientId: recipient._id,
    eventType: 'open',
    classification,
    classificationReason: reason,
    ipHash: hashIp(ip),
    userAgent: (userAgent || '').slice(0, 512),
    referer: (referer || '').slice(0, 512),
    occurredAt
  });

  return event.toJSON();
}

/**
 * Validates and records a click event, returning the safe destination URL for 302 redirect.
 */
export async function resolveAndRecordClickEvent({
  openToken,
  linkId,
  userAgent,
  referer,
  ip,
  method,
  dnsLookup
}: {
  openToken?: string;
  linkId?: string;
  userAgent?: string;
  referer?: string;
  ip?: string;
  method?: string;
  dnsLookup?: DnsLookupFn;
}) {
  if (!openToken || !linkId) {
    throw new AppError('Tracking link not found.', 404, 'TRACKING_LINK_NOT_FOUND');
  }

  const recipient = await Recipient.findOne({ openToken });
  if (!recipient) {
    throw new AppError('Tracking link not found.', 404, 'TRACKING_LINK_NOT_FOUND');
  }

  const email = await Email.findOne({ _id: recipient.emailId, userId: recipient.userId });
  if (!email) {
    throw new AppError('Tracking link not found.', 404, 'TRACKING_LINK_NOT_FOUND');
  }

  const trackedLink = (email.trackedLinks || []).find((l) => l.linkId === linkId);
  if (!trackedLink) {
    throw new AppError('Tracking link not found.', 404, 'TRACKING_LINK_NOT_FOUND');
  }

  const safeDestination = await validateSafeRedirectUrl(trackedLink.destinationUrl, { dnsLookup });

  const occurredAt = new Date();
  const { classification, reason } = classifyTrackingRequest({
    userAgent,
    method,
    eventType: 'click',
    sentAt: recipient.sentAt,
    occurredAt
  });

  await TrackingEvent.create({
    userId: recipient.userId,
    emailId: email._id,
    recipientId: recipient._id,
    eventType: 'click',
    linkId: trackedLink.linkId,
    destinationUrl: safeDestination,
    classification,
    classificationReason: reason,
    ipHash: hashIp(ip),
    userAgent: (userAgent || '').slice(0, 512),
    referer: (referer || '').slice(0, 512),
    occurredAt
  });

  return { destinationUrl: safeDestination };
}

/**
 * Lists recent tracking events owned by the authenticated user.
 */
export async function listTrackingEvents(
  userId: string,
  {
    page = 1,
    limit = 30,
    eventType,
    classification,
    emailId
  }: { page?: number; limit?: number; eventType?: string; classification?: string; emailId?: string } = {}
) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 30));
  const skip = (safePage - 1) * safeLimit;

  const filter: Record<string, unknown> = { userId };
  if (eventType && ['open', 'click'].includes(eventType)) {
    filter.eventType = eventType;
  }
  if (
    classification &&
    ['likely_human', 'proxy_or_mpp', 'bot_or_scanner', 'unknown'].includes(classification)
  ) {
    filter.classification = classification;
  }
  if (emailId) {
    filter.emailId = emailId;
  }

  const [events, total] = await Promise.all([
    TrackingEvent.find(filter)
      .sort({ occurredAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .populate('emailId', 'subject provider')
      .populate('recipientId', 'recipientEmail recipientName'),
    TrackingEvent.countDocuments(filter)
  ]);

  const items = events.map((ev: any) => {
    const json = ev.toJSON();
    return {
      ...json,
      emailSubject: ev.emailId?.subject || null,
      recipientEmail: ev.recipientId?.recipientEmail || null,
      emailId: ev.emailId?._id ? String(ev.emailId._id) : String(json.emailId),
      recipientId: ev.recipientId?._id ? String(ev.recipientId._id) : String(json.recipientId)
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
 * Returns per-recipient tracking breakdown and timeline for an owned email.
 */
export async function getEmailTrackingSummary(emailId: string, userId: string) {
  const email = await findOwnedById(Email, emailId, userId, { label: 'Email' });
  const [recipients, events] = await Promise.all([
    Recipient.find({ userId, emailId: email._id }).sort({ createdAt: 1 }),
    TrackingEvent.find({ userId, emailId: email._id }).sort({ occurredAt: -1 }).limit(200)
  ]);

  const statsByRecipient = new Map();
  for (const r of recipients) {
    statsByRecipient.set(String(r._id), {
      recipientId: String(r._id),
      recipientEmail: r.recipientEmail,
      deliveryStatus: r.deliveryStatus,
      recordedOpens: 0,
      likelyHumanOpens: 0,
      proxyOrBotOpens: 0,
      recordedClicks: 0,
      likelyHumanClicks: 0,
      lastActivityAt: null
    });
  }

  for (const ev of events) {
    const stat = statsByRecipient.get(String(ev.recipientId));
    if (!stat) continue;
    if (!stat.lastActivityAt || ev.occurredAt > stat.lastActivityAt) {
      stat.lastActivityAt = ev.occurredAt;
    }
    if (ev.eventType === 'open') {
      stat.recordedOpens += 1;
      if (ev.classification === 'likely_human') stat.likelyHumanOpens += 1;
      if (ev.classification === 'proxy_or_mpp' || ev.classification === 'bot_or_scanner') {
        stat.proxyOrBotOpens += 1;
      }
    } else if (ev.eventType === 'click') {
      stat.recordedClicks += 1;
      if (ev.classification === 'likely_human') stat.likelyHumanClicks += 1;
    }
  }

  return {
    email: email.toJSON(),
    recipientStats: [...statsByRecipient.values()],
    events: events.map((e) => e.toJSON())
  };
}
