import { getHealthStatus } from '../services/health.service.js';

/**
 * Controller for GET /api/v1/health.
 */
export function getHealth(req, res) {
  const environment = req.app.locals.env?.NODE_ENV;
  const { httpStatus, body } = getHealthStatus({ environment });
  res.status(httpStatus).json(body);
}
