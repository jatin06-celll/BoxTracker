import dotenv from 'dotenv';
import { type EnvConfig, validateEnv } from '../validators/env.validator.js';

let cachedEnv: EnvConfig | null = null;

/**
 * Loads `.env` (if present) and validates required environment variables.
 */
export function loadEnv(rawEnv?: Record<string, string | undefined>): EnvConfig {
  if (!rawEnv && process.env.SKIP_DOTENV !== 'true') {
    dotenv.config();
  }
  cachedEnv = validateEnv(rawEnv ?? process.env);
  return cachedEnv;
}

/**
 * Returns the already-loaded environment configuration, loading it if needed.
 */
export function getEnv(): EnvConfig {
  if (!cachedEnv) {
    return loadEnv();
  }
  return cachedEnv;
}
