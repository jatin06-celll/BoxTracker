import type { Express } from 'express';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import {
  connectTestDb,
  clearTestDb,
  disconnectTestDb,
  createTestApp
} from './helpers/testDb.js';

describe('Phase 07 — Email Composer & History', () => {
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

  it('returns empty email history and senders for a fresh user and validates send payload', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Sender User',
      email: 'sender@example.com',
      password: 'StrongPassword123!'
    });
    const token = reg.body.data.accessToken;

    const historyRes = await request(app)
      .get('/api/v1/emails')
      .set('Authorization', `Bearer ${token}`);
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.data.items).toEqual([]);

    const sendersRes = await request(app)
      .get('/api/v1/emails/senders')
      .set('Authorization', `Bearer ${token}`);
    expect(sendersRes.status).toBe(200);
    expect(sendersRes.body.data.accounts).toEqual([]);

    const invalidSend = await request(app)
      .post('/api/v1/emails/send')
      .set('Authorization', `Bearer ${token}`)
      .send({ subject: '' });
    expect(invalidSend.status).toBe(400);
  });
});
