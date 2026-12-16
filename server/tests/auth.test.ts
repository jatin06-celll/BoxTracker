import type { Express } from 'express';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { User } from '../src/models/User.model.js';
import {
  connectTestDb,
  clearTestDb,
  disconnectTestDb,
  createTestApp
} from './helpers/testDb.js';

describe('Phase 02 — Authentication & Session Security', () => {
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

  it('registers a user, logs in, reads /me, and rotates refresh tokens', async () => {
    const registerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Alice Tester',
        email: 'alice@example.com',
        password: 'StrongPassword123!'
      });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.data.accessToken).toBeTruthy();
    expect(registerRes.body.data.user.email).toBe('alice@example.com');
    expect(registerRes.body.data.user.passwordHash).toBeUndefined();

    const cookies = registerRes.headers['set-cookie'] as unknown as string[];
    expect(cookies).toBeDefined();
    const xsrfCookie = cookies.find((c: string) => c.startsWith('XSRF-TOKEN='));
    const xsrfToken = xsrfCookie ? xsrfCookie.split(';')[0].split('=')[1] : '';

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${registerRes.body.data.accessToken}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('alice@example.com');

    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', cookies)
      .set('X-CSRF-Token', xsrfToken);

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();
  });

  it('rejects duplicate email registration and invalid passwords', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'StrongPassword123!'
    });

    const dupRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Bob 2',
      email: 'bob@example.com',
      password: 'StrongPassword123!'
    });
    expect(dupRes.status).toBe(409);

    const badLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'bob@example.com',
      password: 'WrongPassword!'
    });
    expect(badLogin.status).toBe(401);
  });

  it('blocks suspended users and unauthenticated requests', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Suspended User',
      email: 'suspended@example.com',
      password: 'StrongPassword123!'
    });

    await User.updateOne(
      { email: 'suspended@example.com' },
      { $set: { status: 'suspended' } }
    );

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${reg.body.data.accessToken}`);

    expect(meRes.status).toBe(403);

    const unauthRes = await request(app).get('/api/v1/auth/me');
    expect(unauthRes.status).toBe(401);
  });
});
