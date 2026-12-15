import { apiClient } from './client';

export async function listSendersRequest() {
  const { data } = await apiClient.get('/emails/senders');
  return data.data.accounts;
}

export async function sendEmailRequest(payload, idempotencyKey) {
  const { data } = await apiClient.post('/emails/send', payload, {
    headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined
  });
  return data.data;
}

export async function listEmailsRequest({ page = 1, limit = 15, status, search } = {}) {
  const { data } = await apiClient.get('/emails', {
    params: { page, limit, status: status || undefined, search: search || undefined }
  });
  return data.data;
}

export async function getEmailDetailRequest(emailId) {
  const { data } = await apiClient.get(`/emails/${emailId}`);
  return data.data;
}
