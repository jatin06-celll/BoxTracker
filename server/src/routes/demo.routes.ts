import { Router } from 'express';
import {
  clearDemoHandler,
  getDemoStatusHandler,
  seedDemoHandler
} from '../controllers/demo.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.use(requireAuth);

router.get('/status', getDemoStatusHandler);
router.post('/seed', seedDemoHandler);
router.delete('/clear', clearDemoHandler);

export default router;
