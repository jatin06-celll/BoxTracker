import type { Express } from 'express';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import {
  connectTestDb,
  clearTestDb,
  disconnectTestDb,
  createTestApp
} from './helpers/testDb.js';

describe('Demo Data Seeding & Cleanup', () => {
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

  it('seeds demo data, reports status, and clears demo data cleanly', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Demo User',
      email: 'demouser@example.com',
      password: 'StrongPassword123!'
    });
    const token = reg.body.data.accessToken;

    const seedRes = await request(app)
      .post('/api/v1/demo/seed')
      .set('Authorization', `Bearer ${token}`);
    expect(seedRes.status).toBe(201);

    const statusAfterSeed = await request(app)
      .get('/api/v1/demo/status')
      .set('Authorization', `Bearer ${token}`);
    expect(statusAfterSeed.status).toBe(200);
    expect(statusAfterSeed.body.data.hasDemoData).toBe(true);

    const clearRes = await request(app)
      .delete('/api/v1/demo/clear')
      .set('Authorization', `Bearer ${token}`);
    expect(clearRes.status).toBe(200);

    const statusAfterClear = await request(app)
      .get('/api/v1/demo/status')
      .set('Authorization', `Bearer ${token}`);
    expect(statusAfterClear.body.data.hasDemoData).toBe(false);
  });
});
