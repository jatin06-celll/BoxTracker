import type { Express } from 'express';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import {
  connectTestDb,
  clearTestDb,
  disconnectTestDb,
  createTestApp
} from './helpers/testDb.js';

describe('Phase 09 — Analytics Endpoints', () => {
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

  it('returns overview, clicks, and recipients analytics for authenticated user', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Analyst',
      email: 'analyst@example.com',
      password: 'StrongPassword123!'
    });
    const token = reg.body.data.accessToken;

    const overview = await request(app)
      .get('/api/v1/analytics/overview?range=30d')
      .set('Authorization', `Bearer ${token}`);
    expect(overview.status).toBe(200);
    expect(overview.body.data.metrics).toBeDefined();

    const clicks = await request(app)
      .get('/api/v1/analytics/clicks')
      .set('Authorization', `Bearer ${token}`);
    expect(clicks.status).toBe(200);

    const recipients = await request(app)
      .get('/api/v1/analytics/recipients')
      .set('Authorization', `Bearer ${token}`);
    expect(recipients.status).toBe(200);
  });
});
