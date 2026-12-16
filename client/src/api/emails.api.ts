import { apiClient } from './client';

export async function listSendersRequest() {
  const { data } = await apiClient.get('/emails/senders');
  return data.data.accounts;
}

export async function sendEmailRequest(payload: Record<string, unknown>, idempotencyKey?: string) {
  const { data } = await apiClient.post('/emails/send', payload, {
    headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined
  });
  return data.data;
}

export interface ListEmailsParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}

export async function listEmailsRequest({ page = 1, limit = 15, status, search }: ListEmailsParams = {}) {
  const { data } = await apiClient.get('/emails', {
    params: { page, limit, status: status || undefined, search: search || undefined }
  });
  return data.data;
}

export async function getEmailDetailRequest(emailId: string) {
  const { data } = await apiClient.get(`/emails/${emailId}`);
  return data.data;
}
