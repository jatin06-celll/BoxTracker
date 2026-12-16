import crypto from 'node:crypto';
import { ConnectedAccount, Email, Recipient, TrackingEvent } from '../../models/index.js';

function daysAgo(days: number, hoursOffset = 0): Date {
  return new Date(Date.now() - (days * 24 - hoursOffset) * 60 * 60 * 1000);
}

/**
 * Returns whether the user currently has seeded demo records.
 */
export async function getDemoStatus(userId: string) {
  const demoEmailCount = await Email.countDocuments({ userId, isDemo: true });
  return {
    hasDemoData: demoEmailCount > 0,
    demoEmailCount
  };
}

/**
 * Seeds realistic, clearly labeled `[DEMO]` records for the authenticated user.
 * Idempotent: if demo data already exists, returns current counts without duplicating.
 */
export async function seedDemoData(userId: string) {
  const existingCount = await Email.countDocuments({ userId, isDemo: true });
  if (existingCount > 0) {
    return {
      seeded: false,
      alreadyExists: true,
      demoEmailCount: existingCount
    };
  }

  let demoAccount = await ConnectedAccount.findOne({
    userId,
    provider: 'smtp',
    emailAddress: 'demo.sender@boxtracker.demo'
  });

  if (!demoAccount) {
    demoAccount = await ConnectedAccount.create({
      userId,
      provider: 'smtp',
      emailAddress: 'demo.sender@boxtracker.demo',
      displayName: 'BoxTracker Demo Sender',
      status: 'connected',
      smtpConfig: {
        host: 'smtp.boxtracker.demo',
        port: 465,
        secure: true,
        username: 'demo.sender@boxtracker.demo'
      },
      lastVerifiedAt: daysAgo(6),
      isDemo: true
    });
  } else {
    demoAccount.status = 'connected';
    demoAccount.isDemo = true;
    await demoAccount.save();
  }

  const demoSpecs = [
    {
      subject: '[DEMO] Q4 Partnership Outreach — BoxTracker',
      daysAgo: 5,
      recipients: [
        { email: 'sarah.chen@acme.io', name: 'Sarah Chen', opens: ['likely_human', 'likely_human'], clicks: ['https://boxtracker.app/pricing'] },
        { email: 'marcus.lee@northstar.dev', name: 'Marcus Lee', opens: ['proxy_or_mpp'], clicks: [] }
      ]
    },
    {
      subject: '[DEMO] Product Demo Follow-up & Recording',
      daysAgo: 3,
      recipients: [
        { email: 'priya.patel@finscale.co', name: 'Priya Patel', opens: ['likely_human'], clicks: ['https://boxtracker.app/docs', 'https://boxtracker.app/pricing'] },
        { email: 'david.kim@cloudops.io', name: 'David Kim', opens: ['bot_or_scanner'], clicks: [] }
      ]
    },
    {
      subject: '[DEMO] Enterprise Security & Compliance Overview',
      daysAgo: 2,
      recipients: [
        { email: 'elena.rostova@horizon.ai', name: 'Elena Rostova', opens: ['likely_human'], clicks: ['https://boxtracker.app/docs'] }
      ]
    },
    {
      subject: '[DEMO] Onboarding Check-in — Week 1',
      daysAgo: 1,
      recipients: [
        { email: 'alex.rivera@meridian.org', name: 'Alex Rivera', opens: ['likely_human'], clicks: [] }
      ]
    }
  ];

  let emailsCreated = 0;
  let eventsCreated = 0;

  for (const spec of demoSpecs) {
    const sentAt = daysAgo(spec.daysAgo);
    const linksMap = new Map();
    const trackedLinks = [];

    for (const r of spec.recipients) {
      for (const url of r.clicks) {
        if (!linksMap.has(url)) {
          const linkId = `lnk_demo_${crypto.randomBytes(4).toString('hex')}`;
          linksMap.set(url, linkId);
          trackedLinks.push({ linkId, destinationUrl: url });
        }
      }
    }

    const emailDoc = await Email.create({
      userId,
      connectedAccountId: demoAccount._id,
      provider: 'smtp',
      subject: spec.subject,
      bodyHtml: `<p>Demo message for <strong>${spec.subject}</strong>.</p>`,
      bodyText: `Demo message for ${spec.subject}.`,
      status: 'sent',
      trackingEnabled: true,
      trackedLinks,
      sentAt,
      createdAt: sentAt,
      isDemo: true
    });
    emailsCreated += 1;

    for (const r of spec.recipients) {
      const recipientDoc = await Recipient.create({
        userId,
        emailId: emailDoc._id,
        recipientEmail: r.email,
        recipientName: r.name,
        openToken: `demo_${crypto.randomBytes(16).toString('hex')}`,
        deliveryStatus: 'sent',
        sentAt,
        createdAt: sentAt,
        isDemo: true
      });

      const eventsToInsert: any[] = [];
      r.opens.forEach((classification, idx) => {
        eventsToInsert.push({
          userId,
          emailId: emailDoc._id,
          recipientId: recipientDoc._id,
          eventType: 'open',
          classification,
          classificationReason:
            classification === 'likely_human'
              ? 'Demo: Standard browser request'
              : classification === 'proxy_or_mpp'
                ? 'Demo: Gmail / Apple MPP proxy'
                : 'Demo: Automated security scanner',
          userAgent: 'BoxTracker-Demo-Agent',
          occurredAt: new Date(sentAt.getTime() + (idx + 1) * 3600 * 1000),
          isDemo: true
        });
      });

      r.clicks.forEach((url, idx) => {
        eventsToInsert.push({
          userId,
          emailId: emailDoc._id,
          recipientId: recipientDoc._id,
          eventType: 'click',
          linkId: linksMap.get(url),
          destinationUrl: url,
          classification: 'likely_human',
          classificationReason: 'Demo: Standard browser click',
          userAgent: 'BoxTracker-Demo-Agent',
          occurredAt: new Date(sentAt.getTime() + (idx + 2) * 3600 * 1000),
          isDemo: true
        });
      });

      if (eventsToInsert.length > 0) {
        await TrackingEvent.insertMany(eventsToInsert);
        eventsCreated += eventsToInsert.length;
      }
    }
  }

  return {
    seeded: true,
    alreadyExists: false,
    demoEmailCount: emailsCreated,
    eventsCreated
  };
}

/**
 * Removes all demo records owned by the authenticated user while keeping real records intact.
 */
export async function clearDemoData(userId: string) {
  const [eventsRes, recipientsRes, emailsRes, accountsRes] = await Promise.all([
    TrackingEvent.deleteMany({ userId, isDemo: true }),
    Recipient.deleteMany({ userId, isDemo: true }),
    Email.deleteMany({ userId, isDemo: true }),
    ConnectedAccount.deleteMany({ userId, isDemo: true })
  ]);

  return {
    cleared: true,
    deleted: {
      events: eventsRes.deletedCount,
      recipients: recipientsRes.deletedCount,
      emails: emailsRes.deletedCount,
      accounts: accountsRes.deletedCount
    }
  };
}
