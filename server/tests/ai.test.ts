import type { Express } from 'express';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import {
  connectTestDb,
  clearTestDb,
  disconnectTestDb,
  createTestApp
} from './helpers/testDb.js';

describe('Phase 10 — AI Intelligence & Consent Controls', () => {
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

  it('returns AI status and updates consent preferences', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'AI User',
      email: 'aiuser@example.com',
      password: 'StrongPassword123!'
    });
    const token = reg.body.data.accessToken;

    const statusRes = await request(app)
      .get('/api/v1/ai/status')
      .set('Authorization', `Bearer ${token}`);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.configured).toBe(true);

    const prefRes = await request(app)
      .patch('/api/v1/ai/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send({ aiConsent: true });
    expect(prefRes.status).toBe(200);
    expect(prefRes.body.data.aiConsent).toBe(true);
  });
});
