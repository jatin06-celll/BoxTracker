import { apiClient } from './client';

export async function listTrackingEventsRequest({ page = 1, limit = 30, eventType, classification, emailId } = {}) {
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

export async function getEmailTrackingSummaryRequest(emailId) {
  const { data } = await apiClient.get(`/tracking/emails/${emailId}`);
  return data.data;
}
