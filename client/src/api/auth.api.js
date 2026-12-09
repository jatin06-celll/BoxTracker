import { apiClient } from './client';

export async function registerRequest(payload) {
  const { data } = await apiClient.post('/auth/register', payload);
  return data.data;
}

export async function loginRequest(payload) {
  const { data } = await apiClient.post('/auth/login', payload);
  return data.data;
}

export async function refreshRequest() {
  const { data } = await apiClient.post('/auth/refresh');
  return data.data;
}

export async function logoutRequest() {
  const { data } = await apiClient.post('/auth/logout');
  return data.data;
}

export async function getMeRequest() {
  const { data } = await apiClient.get('/auth/me');
  return data.data;
}

export async function updateMeRequest(payload) {
  const { data } = await apiClient.patch('/auth/me', payload);
  return data.data;
}
