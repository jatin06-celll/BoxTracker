import type { Express } from 'express';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import {
  connectTestDb,
  clearTestDb,
  disconnectTestDb,
  createTestApp
} from './helpers/testDb.js';

describe('Phase 11 — Security & Cross-Tenant Isolation Audit', () => {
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

  it('sanitizes NoSQL operator keys in request bodies and sets security headers', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: { $ne: '' }, password: 'anything' });

    expect(res.status).toBe(400);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('prevents cross-tenant access to email details', async () => {
    const regA = await request(app).post('/api/v1/auth/register').send({
      name: 'Tenant A',
      email: 'tenanta@example.com',
      password: 'StrongPassword123!'
    });
    const regB = await request(app).post('/api/v1/auth/register').send({
      name: 'Tenant B',
      email: 'tenantb@example.com',
      password: 'StrongPassword123!'
    });

    await request(app)
      .post('/api/v1/demo/seed')
      .set('Authorization', `Bearer ${regA.body.data.accessToken}`);

    const listA = await request(app)
      .get('/api/v1/emails')
      .set('Authorization', `Bearer ${regA.body.data.accessToken}`);
    const firstEmailId = listA.body.data.items[0].id;

    const stealRes = await request(app)
      .get(`/api/v1/emails/${firstEmailId}`)
      .set('Authorization', `Bearer ${regB.body.data.accessToken}`);
    expect(stealRes.status).toBe(404);
  });
});
