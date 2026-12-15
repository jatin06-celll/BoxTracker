import {
  createSmtpAccount,
  disconnectSmtpAccount,
  listSmtpAccounts,
  updateSmtpAccount,
  verifySmtpCredentials,
  verifyStoredSmtpAccount
} from '../modules/smtp/smtp.service.js';

export async function getSmtpAccounts(req, res, next) {
  try {
    const accounts = await listSmtpAccounts(req.user.id);
    res.status(200).json({
      success: true,
      data: { accounts }
    });
  } catch (err) {
    next(err);
  }
}

export async function testSmtpConnection(req, res, next) {
  try {
    const deps = req.app.locals.smtpDeps;
    await verifySmtpCredentials(req.body, deps);
    res.status(200).json({
      success: true,
      data: { verified: true, message: 'SMTP connection verified successfully.' }
    });
  } catch (err) {
    next(err);
  }
}

export async function addSmtpAccount(req, res, next) {
  try {
    const env = req.app.locals.env;
    const deps = req.app.locals.smtpDeps;
    const account = await createSmtpAccount(req.user.id, req.body, env, deps);
    res.status(201).json({
      success: true,
      data: { account }
    });
  } catch (err) {
    next(err);
  }
}

export async function editSmtpAccount(req, res, next) {
  try {
    const env = req.app.locals.env;
    const deps = req.app.locals.smtpDeps;
    const account = await updateSmtpAccount(req.params.id, req.user.id, req.body, env, deps);
    res.status(200).json({
      success: true,
      data: { account }
    });
  } catch (err) {
    next(err);
  }
}

export async function verifySmtpAccountById(req, res, next) {
  try {
    const env = req.app.locals.env;
    const deps = req.app.locals.smtpDeps;
    const account = await verifyStoredSmtpAccount(req.params.id, req.user.id, env, deps);
    res.status(200).json({
      success: true,
      data: { account }
    });
  } catch (err) {
    next(err);
  }
}

export async function disconnectSmtp(req, res, next) {
  try {
    const account = await disconnectSmtpAccount(req.params.id, req.user.id);
    res.status(200).json({
      success: true,
      data: { account }
    });
  } catch (err) {
    next(err);
  }
}
