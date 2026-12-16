import { Router } from 'express';
import {
  addSmtpAccount,
  disconnectSmtp,
  editSmtpAccount,
  getSmtpAccounts,
  testSmtpConnection,
  verifySmtpAccountById
} from '../controllers/smtp.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { createSmtpSchema, testSmtpSchema, updateSmtpSchema } from '../validators/smtp.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/accounts', getSmtpAccounts);
router.post('/accounts/test', validateBody(testSmtpSchema), testSmtpConnection);
router.post('/accounts', validateBody(createSmtpSchema), addSmtpAccount);
router.patch('/accounts/:id', validateBody(updateSmtpSchema), editSmtpAccount);
router.post('/accounts/:id/verify', verifySmtpAccountById);
router.delete('/accounts/:id', disconnectSmtp);

export default router;
