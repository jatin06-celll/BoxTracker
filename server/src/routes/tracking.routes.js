import { Router } from 'express';
import {
  getEmailTrackingHandler,
  getTrackingEventsHandler,
  handleClickRedirect,
  handleOpenPixel
} from '../controllers/tracking.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

export const publicTrackingRouter = Router();
publicTrackingRouter.get('/o/:openToken', handleOpenPixel);
publicTrackingRouter.get('/c/:openToken/:linkId', handleClickRedirect);

export const apiTrackingRouter = Router();
apiTrackingRouter.use(requireAuth);
apiTrackingRouter.get('/events', getTrackingEventsHandler);
apiTrackingRouter.get('/emails/:id', getEmailTrackingHandler);
