import type { NextFunction, Request, Response } from 'express';
import {
  analyzeReplySentiment,
  answerAnalyticsQuestion,
  generateEmailDraft,
  generateEngagementRecommendations,
  generateFollowupDraft,
  getAiStatusAndPreferences,
  rewriteEmailDraft,
  updateAiConsent
} from '../modules/ai/ai.service.js';

export async function getAiStatusHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await getAiStatusAndPreferences(req.user!.id, req.app.locals.env);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateAiPreferencesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await updateAiConsent(req.user!.id, req.body.aiConsent);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function writeEmailHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await generateEmailDraft(
      req.user!.id,
      req.body,
      req.app.locals.env,
      req.app.locals.aiDeps
    );
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function rewriteEmailHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await rewriteEmailDraft(
      req.user!.id,
      req.body,
      req.app.locals.env,
      req.app.locals.aiDeps
    );
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function followupEmailHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await generateFollowupDraft(
      req.user!.id,
      req.body,
      req.app.locals.env,
      req.app.locals.aiDeps
    );
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function sentimentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await analyzeReplySentiment(
      req.user!.id,
      req.body,
      req.app.locals.env,
      req.app.locals.aiDeps
    );
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function recommendationsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await generateEngagementRecommendations(
      req.user!.id,
      req.body,
      req.app.locals.env,
      req.app.locals.aiDeps
    );
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function analyticsQaHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await answerAnalyticsQuestion(
      req.user!.id,
      req.body,
      req.app.locals.env,
      req.app.locals.aiDeps
    );
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
