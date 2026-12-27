import mongoose from 'mongoose';
import { ConnectedAccount, Email, Recipient, TrackingEvent } from '../../models/index.js';
import { AppError } from '../../utils/AppError.js';

const RANGE_DAYS: Record<string, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90
};

export interface DateBoundsInput {
  range?: string;
  from?: string;
  to?: string;
}

export function resolveDateBounds({ range = '30d', from, to }: DateBoundsInput = {}) {
  const end = to ? new Date(to) : new Date();
  if (Number.isNaN(end.getTime())) {
    throw new AppError('Invalid "to" date.', 400, 'INVALID_DATE_RANGE');
  }

  let start = null;
  if (from) {
    start = new Date(from);
    if (Number.isNaN(start.getTime())) {
      throw new AppError('Invalid "from" date.', 400, 'INVALID_DATE_RANGE');
    }
  } else if (range !== 'all' && RANGE_DAYS[range]) {
    start = new Date(end.getTime() - RANGE_DAYS[range] * 24 * 60 * 60 * 1000);
  }

  if (start && start > end) {
    throw new AppError('"from" date must be before "to" date.', 400, 'INVALID_DATE_RANGE');
  }

  return { start, end };
}

function buildDateMatch(field: string, { start, end }: { start: Date | null; end: Date }) {
  const cond: Record<string, Date> = { $lte: end };
  if (start) {
    cond.$gte = start;
  }
  return { [field]: cond };
}

function roundRate(numerator: number, denominator: number): number {
  if (!denominator) return 0;
  return Math.round((numerator / denominator) * 1000) / 10;
}

/**
 * Computes real overview metrics, daily time series, and top links for the authenticated user.
 */
export async function getAnalyticsOverview(userId: string, query: DateBoundsInput = {}) {
  const ownerId = new mongoose.Types.ObjectId(userId);
  const bounds = resolveDateBounds(query);

  const emailDateMatch = buildDateMatch('createdAt', bounds);
  const eventDateMatch = buildDateMatch('occurredAt', bounds);

  const [
    emailStatsAgg,
    deliveredRecipientsCount,
    eventSummaryAgg,
    uniqueOpenRecipientsAgg,
    uniqueOpenRecipientsAllAgg,
    uniqueClickRecipientsAgg,
    emailDailyAgg,
    eventDailyAgg,
    connectedAccountsCount
  ] = await Promise.all([
    Email.aggregate([
      {
        $match: {
          userId: ownerId,
          status: { $in: ['sent', 'partial_failure'] },
          ...emailDateMatch
        }
      },
      {
        $group: {
          _id: null,
          totalEmailsSent: { $sum: 1 },
          totalTrackedEmails: {
            $sum: { $cond: [{ $eq: ['$trackingEnabled', true] }, 1, 0] }
          }
        }
      }
    ]),
    Recipient.countDocuments({
      userId: ownerId,
      deliveryStatus: 'sent',
      ...emailDateMatch
    }),
    TrackingEvent.aggregate([
      { $match: { userId: ownerId, ...eventDateMatch } },
      {
        $group: {
          _id: '$eventType',
          total: { $sum: 1 },
          likelyHuman: {
            $sum: { $cond: [{ $eq: ['$classification', 'likely_human'] }, 1, 0] }
          },
          proxyOrBot: {
            $sum: {
              $cond: [{ $in: ['$classification', ['proxy_or_mpp', 'bot_or_scanner']] }, 1, 0]
            }
          }
        }
      }
    ]),
    TrackingEvent.distinct('recipientId', {
      userId: ownerId,
      eventType: 'open',
      classification: 'likely_human',
      ...eventDateMatch
    }),
    TrackingEvent.distinct('recipientId', {
      userId: ownerId,
      eventType: 'open',
      $or: [
        { classification: 'likely_human' },
        {
          classification: 'proxy_or_mpp',
          classificationReason: { $in: ['Gmail image proxy', 'Yahoo Mail image proxy'] }
        }
      ],
      ...eventDateMatch
    }),
    TrackingEvent.distinct('recipientId', {
      userId: ownerId,
      eventType: 'click',
      classification: { $in: ['likely_human', 'proxy_or_mpp'] },
      ...eventDateMatch
    }),
    Email.aggregate([
      {
        $match: {
          userId: ownerId,
          status: { $in: ['sent', 'partial_failure'] },
          ...emailDateMatch
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Kolkata' } },
          emailsSent: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]),
    TrackingEvent.aggregate([
      { $match: { userId: ownerId, ...eventDateMatch } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$occurredAt', timezone: 'Asia/Kolkata' } },
          recordedOpens: { $sum: { $cond: [{ $eq: ['$eventType', 'open'] }, 1, 0] } },
          likelyHumanOpens: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$eventType', 'open'] },
                    { $eq: ['$classification', 'likely_human'] }
                  ]
                },
                1,
                0
              ]
            }
          },
          recordedClicks: { $sum: { $cond: [{ $eq: ['$eventType', 'click'] }, 1, 0] } },
          likelyHumanClicks: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$eventType', 'click'] },
                    { $eq: ['$classification', 'likely_human'] }
                  ]
                },
                1,
                0
              ]
            }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]),
    ConnectedAccount.countDocuments({ userId: ownerId, status: 'connected' })
  ]);

  const emailStats = emailStatsAgg[0] || { totalEmailsSent: 0, totalTrackedEmails: 0 };
  const openStats = eventSummaryAgg.find((e) => e._id === 'open') || {
    total: 0,
    likelyHuman: 0,
    proxyOrBot: 0
  };
  const clickStats = eventSummaryAgg.find((e) => e._id === 'click') || {
    total: 0,
    likelyHuman: 0,
    proxyOrBot: 0
  };

  // Merge daily email & tracking buckets
  const dailyMap = new Map();
  for (const row of emailDailyAgg) {
    dailyMap.set(row._id, {
      date: row._id,
      emailsSent: row.emailsSent,
      recordedOpens: 0,
      likelyHumanOpens: 0,
      recordedClicks: 0,
      likelyHumanClicks: 0
    });
  }
  for (const row of eventDailyAgg) {
    const existing = dailyMap.get(row._id) || {
      date: row._id,
      emailsSent: 0,
      recordedOpens: 0,
      likelyHumanOpens: 0,
      recordedClicks: 0,
      likelyHumanClicks: 0
    };
    existing.recordedOpens = row.recordedOpens;
    existing.likelyHumanOpens = row.likelyHumanOpens;
    existing.recordedClicks = row.recordedClicks;
    existing.likelyHumanClicks = row.likelyHumanClicks;
    dailyMap.set(row._id, existing);
  }

  const timeSeries = [...dailyMap.values()].sort((a, b) => a.date.localeCompare(b.date));

  return {
    range: query.range || '30d',
    metrics: {
      totalEmailsSent: emailStats.totalEmailsSent,
      totalTrackedEmails: emailStats.totalTrackedEmails,
      totalDeliveredRecipients: deliveredRecipientsCount,
      connectedAccountsCount,
      recordedOpenEvents: openStats.total,
      likelyHumanOpenEvents: openStats.likelyHuman,
      proxyOrBotOpenEvents: openStats.proxyOrBot,
      uniqueRecipientsOpened: uniqueOpenRecipientsAllAgg.length,
      uniqueRecipientsOpenedLikelyHuman: uniqueOpenRecipientsAgg.length,
      estimatedOpenRate: roundRate(uniqueOpenRecipientsAllAgg.length, deliveredRecipientsCount),
      recordedClickEvents: clickStats.total,
      likelyHumanClickEvents: clickStats.likelyHuman,
      uniqueRecipientsClicked: uniqueClickRecipientsAgg.length,
      clickThroughRate: roundRate(uniqueClickRecipientsAgg.length, deliveredRecipientsCount)
    },
    timeSeries
  };
}

/**
 * Returns aggregated click report by destination URL for the authenticated user.
 */
export async function getClickReport(userId: string, query: DateBoundsInput = {}) {
  const ownerId = new mongoose.Types.ObjectId(userId);
  const bounds = resolveDateBounds(query);
  const eventDateMatch = buildDateMatch('occurredAt', bounds);

  const rows = await TrackingEvent.aggregate([
    {
      $match: {
        userId: ownerId,
        eventType: 'click',
        ...eventDateMatch
      }
    },
    {
      $group: {
        _id: '$destinationUrl',
        totalClicks: { $sum: 1 },
        likelyHumanClicks: {
          $sum: { $cond: [{ $eq: ['$classification', 'likely_human'] }, 1, 0] }
        },
        botOrProxyClicks: {
          $sum: {
            $cond: [{ $in: ['$classification', ['proxy_or_mpp', 'bot_or_scanner']] }, 1, 0]
          }
        },
        uniqueRecipients: { $addToSet: '$recipientId' },
        lastClickedAt: { $max: '$occurredAt' }
      }
    },
    {
      $project: {
        _id: 0,
        destinationUrl: '$_id',
        totalClicks: 1,
        likelyHumanClicks: 1,
        botOrProxyClicks: 1,
        uniqueRecipients: { $size: '$uniqueRecipients' },
        lastClickedAt: 1
      }
    },
    { $sort: { totalClicks: -1, lastClickedAt: -1 } },
    { $limit: 50 }
  ]);

  return rows;
}

/**
 * Lists recipient-level engagement summaries for the authenticated user.
 */
export async function getRecipientEngagementList(userId: string, query: DateBoundsInput = {}) {
  const ownerId = new mongoose.Types.ObjectId(userId);
  const bounds = resolveDateBounds(query);
  const emailDateMatch = buildDateMatch('createdAt', bounds);
  const eventDateMatch = buildDateMatch('occurredAt', bounds);

  const [recipientsAgg, eventsAgg] = await Promise.all([
    Recipient.aggregate([
      { $match: { userId: ownerId, ...emailDateMatch } },
      {
        $group: {
          _id: '$recipientEmail',
          emailsReceived: { $sum: 1 },
          deliveredCount: {
            $sum: { $cond: [{ $eq: ['$deliveryStatus', 'sent'] }, 1, 0] }
          },
          lastSentAt: { $max: '$sentAt' },
          recipientIds: { $push: '$_id' }
        }
      },
      { $sort: { lastSentAt: -1 } },
      { $limit: 50 }
    ]),
    TrackingEvent.aggregate([
      { $match: { userId: ownerId, ...eventDateMatch } },
      {
        $group: {
          _id: '$recipientId',
          recordedOpens: { $sum: { $cond: [{ $eq: ['$eventType', 'open'] }, 1, 0] } },
          likelyHumanOpens: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$eventType', 'open'] },
                    { $eq: ['$classification', 'likely_human'] }
                  ]
                },
                1,
                0
              ]
            }
          },
          recordedClicks: { $sum: { $cond: [{ $eq: ['$eventType', 'click'] }, 1, 0] } },
          lastActivityAt: { $max: '$occurredAt' }
        }
      }
    ])
  ]);

  const eventByRecipientId = new Map(eventsAgg.map((e) => [String(e._id), e]));

  return recipientsAgg.map((rec) => {
    let recordedOpens = 0;
    let likelyHumanOpens = 0;
    let recordedClicks = 0;
    let lastActivityAt = rec.lastSentAt || null;

    for (const rId of rec.recipientIds) {
      const ev = eventByRecipientId.get(String(rId));
      if (!ev) continue;
      recordedOpens += ev.recordedOpens;
      likelyHumanOpens += ev.likelyHumanOpens;
      recordedClicks += ev.recordedClicks;
      if (!lastActivityAt || (ev.lastActivityAt && ev.lastActivityAt > lastActivityAt)) {
        lastActivityAt = ev.lastActivityAt;
      }
    }

    return {
      recipientEmail: rec._id,
      emailsReceived: rec.emailsReceived,
      deliveredCount: rec.deliveredCount,
      recordedOpens,
      likelyHumanOpens,
      recordedClicks,
      lastActivityAt
    };
  });
}

/**
 * Returns chronological timeline (deliveries + open/click events) for a specific recipient email owned by userId.
 */
export async function getRecipientTimeline(userId: string, recipientEmail: string) {
  const normalizedEmail = (recipientEmail || '').trim().toLowerCase();
  if (!normalizedEmail) {
    throw new AppError('Recipient email is required.', 400, 'INVALID_RECIPIENT');
  }

  const recipientDocs = await Recipient.find({
    userId,
    recipientEmail: normalizedEmail
  })
    .populate('emailId', 'subject provider status sentAt')
    .sort({ createdAt: -1 })
    .limit(100);

  if (!recipientDocs.length) {
    return {
      recipientEmail: normalizedEmail,
      timeline: []
    };
  }

  const recipientIds = recipientDocs.map((r) => r._id);
  const events = await TrackingEvent.find({
    userId,
    recipientId: { $in: recipientIds }
  })
    .populate('emailId', 'subject')
    .sort({ occurredAt: -1 })
    .limit(200);

  const timeline: any[] = [];

  for (const r of recipientDocs as any[]) {
    timeline.push({
      id: `send-${r._id}`,
      type: 'email_sent',
      occurredAt: r.sentAt || r.createdAt,
      emailId: r.emailId?._id ? String(r.emailId._id) : String(r.emailId),
      emailSubject: r.emailId?.subject || 'Email',
      deliveryStatus: r.deliveryStatus
    });
  }

  for (const ev of events as any[]) {
    timeline.push({
      id: String(ev._id),
      type: ev.eventType,
      occurredAt: ev.occurredAt,
      emailId: ev.emailId?._id ? String(ev.emailId._id) : String(ev.emailId),
      emailSubject: ev.emailId?.subject || 'Email',
      classification: ev.classification,
      classificationReason: ev.classificationReason,
      destinationUrl: ev.destinationUrl
    });
  }

  timeline.sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());

  return {
    recipientEmail: normalizedEmail,
    timeline
  };
}
