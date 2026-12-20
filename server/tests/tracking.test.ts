import type { Express } from 'express';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { User, Email, Recipient } from '../src/models/index.js';
import { validateSafeRedirectUrl } from '../src/utils/urlValidator.js';
import {
  connectTestDb,
  clearTestDb,
  disconnectTestDb,
  createTestApp
} from './helpers/testDb.js';

describe('Phase 08 — Advanced Tracking & Safe Redirects', () => {
  let app: Express;

  beforeAll(async () => {
    await connectTestDb();
    app = createTestApp(
      {},
      {
        trackingDeps: {
          dnsLookup: async () => [{ address: '93.184.216.34', family: 4 }]
        }
      }
    );
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  it('blocks unsafe redirect schemes and localhost targets', async () => {
    await expect(validateSafeRedirectUrl('javascript:alert(1)')).rejects.toThrow();
    await expect(validateSafeRedirectUrl('http://127.0.0.1/admin')).rejects.toThrow();
    const valid = await validateSafeRedirectUrl('https://example.com/pricing', {
      dnsLookup: async () => [{ address: '93.184.216.34', family: 4 }]
    });
    expect(valid).toBe('https://example.com/pricing');
  });

  it('serves 1x1 GIF on /t/o/:openToken and redirects safely on /t/c/:openToken/:linkId', async () => {
    const user = await User.create({
      name: 'Tracker',
      email: 'tracker@example.com',
      passwordHash: 'hashed-password-value'
    });
    const email = await Email.create({
      userId: user._id,
      connectedAccountId: new mongoose.Types.ObjectId(),
      provider: 'gmail',
      subject: 'Tracked Subject',
      bodyHtml: '<p>Hi</p>',
      bodyText: 'Hi',
      status: 'sent',
      trackedLinks: [
        {
          linkId: 'lnk_1',
          destinationUrl: 'https://example.com/docs',
          label: 'Docs'
        }
      ]
    });
    const openToken = 'tok_' + new mongoose.Types.ObjectId().toString();
    await Recipient.create({
      userId: user._id,
      emailId: email._id,
      recipientEmail: 'lead@example.com',
      openToken
    });

    const pixelRes = await request(app)
      .get(`/t/o/${openToken}`)
      .set('User-Agent', 'Mozilla/5.0');
    expect(pixelRes.status).toBe(200);
    expect(pixelRes.headers['content-type']).toContain('image/gif');

    const clickRes = await request(app)
      .get(`/t/c/${openToken}/lnk_1`)
      .set('User-Agent', 'Mozilla/5.0');
    expect(clickRes.status).toBe(302);
    expect(clickRes.headers.location).toBe('https://example.com/docs');
  });
});
