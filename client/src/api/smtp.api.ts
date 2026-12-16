import { apiClient } from './client';

export async function listSmtpAccountsRequest() {
  const { data } = await apiClient.get('/integrations/smtp/accounts');
  return data.data.accounts;
}

export async function testSmtpConnectionRequest(payload: Record<string, unknown>) {
  const { data } = await apiClient.post('/integrations/smtp/accounts/test', payload);
  return data.data;
}

export async function createSmtpAccountRequest(payload: Record<string, unknown>) {
  const { data } = await apiClient.post('/integrations/smtp/accounts', payload);
  return data.data.account;
}

export async function updateSmtpAccountRequest({ id, payload }: { id: string; payload: Record<string, unknown> }) {
  const { data } = await apiClient.patch(`/integrations/smtp/accounts/${id}`, payload);
  return data.data.account;
}

export async function verifySmtpAccountRequest(id: string) {
  const { data } = await apiClient.post(`/integrations/smtp/accounts/${id}/verify`);
  return data.data.account;
}

export async function disconnectSmtpAccountRequest(id: string) {
  const { data } = await apiClient.delete(`/integrations/smtp/accounts/${id}`);
  return data.data.account;
}
