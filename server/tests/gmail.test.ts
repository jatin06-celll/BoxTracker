import type { Express } from 'express';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import {
  connectTestDb,
  clearTestDb,
  disconnectTestDb,
  createTestApp
} from './helpers/testDb.js';

describe('Phase 05 — Gmail Integration', () => {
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

  it('reports Gmail OAuth configuration status and builds a connect URL for authenticated user', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Gmail User',
      email: 'gmailuser@example.com',
      password: 'StrongPassword123!'
    });
    const token = reg.body.data.accessToken;

    const configRes = await request(app)
      .get('/api/v1/integrations/gmail/config')
      .set('Authorization', `Bearer ${token}`);
    expect(configRes.status).toBe(200);
    expect(configRes.body.data.configured).toBe(true);

    const connectRes = await request(app)
      .get('/api/v1/integrations/gmail/connect')
      .set('Authorization', `Bearer ${token}`);
    expect(connectRes.status).toBe(200);
    expect(connectRes.body.data.authUrl).toContain('accounts.google.com');

    const listRes = await request(app)
      .get('/api/v1/integrations/gmail/accounts')
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.accounts).toEqual([]);
  });
});
