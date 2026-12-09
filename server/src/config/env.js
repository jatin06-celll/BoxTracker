import dotenv from 'dotenv';
import { validateEnv } from '../validators/env.validator.js';

let cachedEnv = null;

/**
 * Loads `.env` (if present) and validates required environment variables.
 * @param {Record<string, string | undefined>} [rawEnv]
 * @returns {{ NODE_ENV: 'development'|'test'|'production', PORT: number, MONGODB_URI: string, CORS_ORIGIN: string }}
 */
export function loadEnv(rawEnv) {
  if (!rawEnv && process.env.SKIP_DOTENV !== 'true') {
    dotenv.config();
  }
  cachedEnv = validateEnv(rawEnv ?? process.env);
  return cachedEnv;
}

/**
 * Returns the already-loaded environment configuration, loading it if needed.
 */
export function getEnv() {
  if (!cachedEnv) {
    return loadEnv();
  }
  return cachedEnv;
}
