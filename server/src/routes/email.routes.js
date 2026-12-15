import { Router } from 'express';
import {
  getEmailByIdHandler,
  getEmailHistoryHandler,
  getSenders,
  sendEmailHandler
} from '../controllers/email.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { sendEmailSchema } from '../validators/email.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/senders', getSenders);
router.get('/', getEmailHistoryHandler);
router.get('/:id', getEmailByIdHandler);
router.post('/send', validateBody(sendEmailSchema), sendEmailHandler);

export default router;
