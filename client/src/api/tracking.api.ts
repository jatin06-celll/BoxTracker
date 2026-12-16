import { apiClient } from './client';

export interface ListTrackingEventsParams {
  page?: number;
  limit?: number;
  eventType?: string;
  classification?: string;
  emailId?: string;
}

export async function listTrackingEventsRequest({ page = 1, limit = 30, eventType, classification, emailId }: ListTrackingEventsParams = {}) {
  const { data } = await apiClient.get('/tracking/events', {
    params: {
      page,
      limit,
      eventType: eventType || undefined,
      classification: classification || undefined,
      emailId: emailId || undefined
    }
  });
  return data.data;
}

export async function getEmailTrackingSummaryRequest(emailId: string) {
  const { data } = await apiClient.get(`/tracking/emails/${emailId}`);
  return data.data;
}
