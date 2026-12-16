import type { NextFunction, Request, Response } from 'express';
import {
  getEmailDetail,
  listAvailableSenders,
  listEmailHistory,
  sendEmail
} from '../modules/emails/email.service.js';

export async function getSenders(req: Request, res: Response, next: NextFunction) {
  try {
    const accounts = await listAvailableSenders(req.user!.id);
    res.status(200).json({
      success: true,
      data: { accounts }
    });
  } catch (err) {
    next(err);
  }
}

export async function sendEmailHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const env = req.app.locals.env;
    const deps = {
      gmailOAuthClient: req.app.locals.gmailOAuthClient,
      ...(req.app.locals.smtpDeps || {}),
      ...(req.app.locals.emailDeps || {})
    };

    const headerKey = req.get('idempotency-key')?.trim();
    const idempotencyKey = headerKey || req.body.idempotencyKey || null;

    const result = await sendEmail(
      req.user!.id,
      { ...req.body, idempotencyKey },
      env,
      deps
    );

    res.status(result.idempotentReplay ? 200 : 201).json({
      success: true,
      data: result
    });
  } catch (err) {
    next(err);
  }
}

export async function getEmailHistoryHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await listEmailHistory(req.user!.id, {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined
    });

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (err) {
    next(err);
  }
}

export async function getEmailByIdHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await getEmailDetail(String(req.params.id), req.user!.id);
    res.status(200).json({
      success: true,
      data: result
    });
  } catch (err) {
    next(err);
  }
}
