import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { validateEnv } from '../src/validators/env.validator.js';

describe('Phase 12 — Deployment Readiness & Single-Service Config', () => {
  it('accepts SERVE_CLIENT=true in env validator', () => {
    const parsed = validateEnv({
      NODE_ENV: 'production',
      PORT: '5000',
      MONGODB_URI: 'mongodb+srv://example.mongodb.net/boxtracker',
      JWT_ACCESS_SECRET: 'a'.repeat(32),
      CREDENTIAL_ENCRYPTION_KEY: 'b'.repeat(64),
      SERVE_CLIENT: 'true'
    });
    expect(parsed.SERVE_CLIENT).toBe('true');
  });

  it('includes render.yaml with free-tier SERVE_CLIENT=true blueprint', () => {
    const renderPath = path.resolve(process.cwd(), '..', 'render.yaml');
    expect(fs.existsSync(renderPath)).toBe(true);
    const content = fs.readFileSync(renderPath, 'utf8');
    expect(content).toContain('SERVE_CLIENT');
    expect(content).toContain('plan: free');
  });
});
