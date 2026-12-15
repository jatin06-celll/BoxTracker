import {
  getAnalyticsOverview,
  getClickReport,
  getRecipientEngagementList,
  getRecipientTimeline
} from '../modules/analytics/analytics.service.js';
import { analyticsQuerySchema } from '../validators/analytics.validator.js';

export async function getOverviewHandler(req, res, next) {
  try {
    const query = analyticsQuerySchema.parse(req.query);
    const data = await getAnalyticsOverview(req.user.id, query);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getClicksHandler(req, res, next) {
  try {
    const query = analyticsQuerySchema.parse(req.query);
    const items = await getClickReport(req.user.id, query);
    res.status(200).json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function getRecipientsHandler(req, res, next) {
  try {
    const query = analyticsQuerySchema.parse(req.query);
    const items = await getRecipientEngagementList(req.user.id, query);
    res.status(200).json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
}

export async function getRecipientTimelineHandler(req, res, next) {
  try {
    const data = await getRecipientTimeline(req.user.id, decodeURIComponent(req.params.email));
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
