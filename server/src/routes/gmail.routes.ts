import { Router } from 'express';
import {
  connectGmail,
  disconnectGmail,
  getGmailAccounts,
  getGmailConfigStatus,
  gmailCallback,
  refreshGmailAccount,
  startGmailOAuth
} from '../controllers/gmail.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/config', requireAuth, getGmailConfigStatus);
router.get('/connect', requireAuth, connectGmail);
router.get('/start', startGmailOAuth);
router.get('/callback', gmailCallback);
router.get('/accounts', requireAuth, getGmailAccounts);
router.post('/accounts/:id/refresh', requireAuth, refreshGmailAccount);
router.delete('/accounts/:id', requireAuth, disconnectGmail);

export default router;
