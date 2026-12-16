import type { Express } from 'express';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { assertSafeExternalHost } from '../src/utils/ssrfGuard.js';
import {
  connectTestDb,
  clearTestDb,
  disconnectTestDb,
  createTestApp
} from './helpers/testDb.js';

describe('Phase 06 — SMTP Integration & SSRF Protection', () => {
  let app: Express;

  beforeAll(async () => {
    await connectTestDb();
    app = createTestApp();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  it('blocks private/loopback IP addresses in SSRF guard', async () => {
    await expect(assertSafeExternalHost('127.0.0.1')).rejects.toThrow();
    await expect(assertSafeExternalHost('169.254.169.254')).rejects.toThrow();
  });

  it('returns empty SMTP account list for new user and rejects invalid payloads', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'SMTP User',
      email: 'smtpuser@example.com',
      password: 'StrongPassword123!'
    });
    const token = reg.body.data.accessToken;

    const listRes = await request(app)
      .get('/api/v1/integrations/smtp/accounts')
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.accounts).toEqual([]);

    const badCreate = await request(app)
      .post('/api/v1/integrations/smtp/accounts')
      .set('Authorization', `Bearer ${token}`)
      .send({ host: '127.0.0.1', port: 587, username: 'u', password: 'p' });
    expect(badCreate.status).toBeGreaterThanOrEqual(400);
  });
});
