import { getDatabaseState } from '../config/db.js';

/**
 * Builds the health status payload for `/api/v1/health`.
 * @param {{ environment?: string }} [options]
 */
export function getHealthStatus({ environment = process.env.NODE_ENV || 'development' } = {}) {
  const database = getDatabaseState();
  const isHealthy = database.readyState === 1;

  return {
    httpStatus: isHealthy ? 200 : 503,
    body: {
      status: isHealthy ? 'ok' : 'degraded',
      service: 'boxtracker-api',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      environment,
      database
    }
  };
}
