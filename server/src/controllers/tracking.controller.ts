import type { NextFunction, Request, Response } from 'express';
import {
  getEmailTrackingSummary,
  listTrackingEvents,
  recordOpenEvent,
  resolveAndRecordClickEvent,
  TRANSPARENT_GIF_BUFFER
} from '../modules/tracking/tracking.service.js';

export async function handleOpenPixel(req: Request, res: Response) {
  try {
    await recordOpenEvent({
      openToken: String(req.params.openToken),
      userAgent: req.get('user-agent'),
      referer: req.get('referer'),
      ip: req.ip,
      method: req.method
    });
  } catch {
    // Always return the 1x1 pixel cleanly to email clients
  }

  res.set({
    'Content-Type': 'image/gif',
    'Content-Length': String(TRANSPARENT_GIF_BUFFER.length),
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    Pragma: 'no-cache',
    Expires: '0'
  });
  res.status(200).send(TRANSPARENT_GIF_BUFFER);
}

export async function handleClickRedirect(req: Request, res: Response, next: NextFunction) {
  try {
    const dnsLookup = req.app.locals.trackingDeps?.dnsLookup || req.app.locals.smtpDeps?.dnsLookup;
    const { destinationUrl } = await resolveAndRecordClickEvent({
      openToken: String(req.params.openToken),
      linkId: String(req.params.linkId),
      userAgent: req.get('user-agent'),
      referer: req.get('referer'),
      ip: req.ip,
      method: req.method,
      dnsLookup
    });

    res.redirect(302, destinationUrl);
  } catch (err) {
    next(err);
  }
}

export async function getTrackingEventsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await listTrackingEvents(req.user!.id, {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 30,
      eventType: typeof req.query.eventType === 'string' ? req.query.eventType : undefined,
      classification: typeof req.query.classification === 'string' ? req.query.classification : undefined,
      emailId: typeof req.query.emailId === 'string' ? req.query.emailId : undefined
    });

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (err) {
    next(err);
  }
}

export async function getEmailTrackingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await getEmailTrackingSummary(String(req.params.id), req.user!.id);
    res.status(200).json({
      success: true,
      data: result
    });
  } catch (err) {
    next(err);
  }
}
