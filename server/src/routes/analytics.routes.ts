import { Router } from 'express';
import {
  getClicksHandler,
  getOverviewHandler,
  getRecipientsHandler,
  getRecipientTimelineHandler
} from '../controllers/analytics.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.use(requireAuth);

router.get('/overview', getOverviewHandler);
router.get('/clicks', getClicksHandler);
router.get('/recipients', getRecipientsHandler);
router.get('/recipients/:email/timeline', getRecipientTimelineHandler);

export default router;
