import { apiClient } from './client';

export interface DateRangeParams {
  range?: string;
  from?: string;
  to?: string;
}

export async function getAnalyticsOverviewRequest({ range = '30d', from, to }: DateRangeParams = {}) {
  const { data } = await apiClient.get('/analytics/overview', {
    params: { range, from: from || undefined, to: to || undefined }
  });
  return data.data;
}

export async function getClickReportRequest({ range = '30d', from, to }: DateRangeParams = {}) {
  const { data } = await apiClient.get('/analytics/clicks', {
    params: { range, from: from || undefined, to: to || undefined }
  });
  return data.data.items;
}

export async function getRecipientEngagementRequest({ range = '30d', from, to }: DateRangeParams = {}) {
  const { data } = await apiClient.get('/analytics/recipients', {
    params: { range, from: from || undefined, to: to || undefined }
  });
  return data.data.items;
}

export async function getRecipientTimelineRequest(recipientEmail: string) {
  const { data } = await apiClient.get(
    `/analytics/recipients/${encodeURIComponent(recipientEmail)}/timeline`
  );
  return data.data;
}
