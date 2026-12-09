import { apiClient } from './client';

export async function getDemoStatusRequest() {
  const { data } = await apiClient.get('/demo/status');
  return data.data;
}

export async function seedDemoDataRequest() {
  const { data } = await apiClient.post('/demo/seed');
  return data.data;
}

export async function clearDemoDataRequest() {
  const { data } = await apiClient.delete('/demo/clear');
  return data.data;
}
