import type { Express } from 'express';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../../src/app.js';
import { loadEnv } from '../../src/config/env.js';
import type { AppOptions } from '../../src/types/express.js';

let mongoServer: MongoMemoryServer | null = null;

export function initTestEnv(overrides: Record<string, string | undefined> = {}) {
  process.env.SKIP_DOTENV = 'true';
  return loadEnv({
    NODE_ENV: 'test',
    PORT: '5001',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/boxtracker-test',
    CORS_ORIGIN: 'http://localhost:5173',
    CLIENT_URL: 'http://localhost:5173',
    TRACKING_BASE_URL: 'http://localhost:5000',
    JWT_ACCESS_SECRET: 'test-access-secret-must-be-at-least-32-chars-long',
    JWT_ACCESS_EXPIRES_IN: '15m',
    REFRESH_TOKEN_EXPIRES_DAYS: '7',
    BCRYPT_SALT_ROUNDS: '4',
    CREDENTIAL_ENCRYPTION_KEY:
      '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    GOOGLE_CLIENT_ID: 'test-google-client-id',
    GOOGLE_CLIENT_SECRET: 'test-google-client-secret',
    GOOGLE_REDIRECT_URI: 'http://localhost:5000/api/v1/integrations/gmail/callback',
    AI_API_KEY: 'test-ai-key',
    AI_BASE_URL: 'https://generativelanguage.googleapis.com/v1beta/openai',
    AI_MODEL: 'gemini-3.5-flash-lite',
    SERVE_CLIENT: 'false',
    ...overrides
  });
}

export async function connectTestDb() {
  initTestEnv();
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
  return uri;
}

export async function clearTestDb() {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

export async function disconnectTestDb() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = null;
  }
}

export function createTestApp(overrides: Record<string, string | undefined> = {}, appOptions: AppOptions = {}): Express {
  const env = initTestEnv(overrides);
  return createApp(env, {
    authRateLimitMax: 1000,
    authRateLimitWindowMs: 60_000,
    ...appOptions
  });
}
