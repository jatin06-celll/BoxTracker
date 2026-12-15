import { Router } from 'express';
import {
  analyticsQaHandler,
  followupEmailHandler,
  getAiStatusHandler,
  recommendationsHandler,
  rewriteEmailHandler,
  sentimentHandler,
  updateAiPreferencesHandler,
  writeEmailHandler
} from '../controllers/ai.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import {
  aiAnalyticsQaSchema,
  aiFollowupSchema,
  aiPreferencesSchema,
  aiRecommendationsSchema,
  aiRewriteSchema,
  aiSentimentSchema,
  aiWriteSchema
} from '../validators/ai.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/status', getAiStatusHandler);
router.patch('/preferences', validateBody(aiPreferencesSchema), updateAiPreferencesHandler);
router.post('/write', validateBody(aiWriteSchema), writeEmailHandler);
router.post('/rewrite', validateBody(aiRewriteSchema), rewriteEmailHandler);
router.post('/followup', validateBody(aiFollowupSchema), followupEmailHandler);
router.post('/sentiment', validateBody(aiSentimentSchema), sentimentHandler);
router.post('/recommendations', validateBody(aiRecommendationsSchema), recommendationsHandler);
router.post('/analytics-qa', validateBody(aiAnalyticsQaSchema), analyticsQaHandler);

export default router;
