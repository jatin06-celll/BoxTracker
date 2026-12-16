import type { EnvConfig } from '../validators/env.validator.js';

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  role: string;
  status?: string;
}

export interface AppOptions {
  gmailOAuthClient?: Record<string, any>;
  smtpDeps?: Record<string, any>;
  emailDeps?: Record<string, any>;
  trackingDeps?: Record<string, any>;
  aiDeps?: Record<string, any>;
  apiRateLimitMax?: number;
  authRateLimitMax?: number;
  authRateLimitWindowMs?: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
    interface Locals {
      env: EnvConfig;
      gmailOAuthClient?: Record<string, any>;
      smtpDeps?: Record<string, any>;
      emailDeps?: Record<string, any>;
      trackingDeps?: Record<string, any>;
      aiDeps?: Record<string, any>;
    }
  }
}
