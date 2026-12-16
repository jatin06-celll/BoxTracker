import { apiClient } from './client';

export async function getGmailConfigRequest() {
  const { data } = await apiClient.get('/integrations/gmail/config');
  return data.data;
}

export async function getGmailConnectUrlRequest() {
  const { data } = await apiClient.get('/integrations/gmail/connect');
  return data.data;
}

export async function listGmailAccountsRequest() {
  const { data } = await apiClient.get('/integrations/gmail/accounts');
  return data.data.accounts;
}

export async function refreshGmailAccountRequest(accountId: string) {
  const { data } = await apiClient.post(`/integrations/gmail/accounts/${accountId}/refresh`);
  return data.data;
}

export async function disconnectGmailAccountRequest(accountId: string) {
  const { data } = await apiClient.delete(`/integrations/gmail/accounts/${accountId}`);
  return data.data.account;
}
