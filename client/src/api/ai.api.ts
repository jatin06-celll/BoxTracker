import { apiClient } from './client';

export async function getAiStatusRequest() {
  const { data } = await apiClient.get('/ai/status');
  return data.data;
}

export async function updateAiConsentRequest(aiConsent: boolean) {
  const { data } = await apiClient.patch('/ai/preferences', { aiConsent });
  return data.data;
}

export async function aiWriteRequest(payload: Record<string, unknown>) {
  const { data } = await apiClient.post('/ai/write', payload);
  return data.data;
}

export async function aiRewriteRequest(payload: Record<string, unknown>) {
  const { data } = await apiClient.post('/ai/rewrite', payload);
  return data.data;
}

export async function aiFollowupRequest(payload: Record<string, unknown>) {
  const { data } = await apiClient.post('/ai/followup', payload);
  return data.data;
}

export async function aiSentimentRequest(payload: Record<string, unknown>) {
  const { data } = await apiClient.post('/ai/sentiment', payload);
  return data.data;
}

export async function aiRecommendationsRequest(payload: Record<string, unknown>) {
  const { data } = await apiClient.post('/ai/recommendations', payload);
  return data.data;
}

export async function aiAnalyticsQaRequest(payload: Record<string, unknown>) {
  const { data } = await apiClient.post('/ai/analytics-qa', payload);
  return data.data;
}
