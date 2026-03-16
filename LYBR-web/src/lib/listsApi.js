import { apiClient } from './apiClient';

export async function toggleFavorite(studioId) {
  const { data } = await apiClient.post(`/studios/${studioId}/favorite`);
  return data;
}

export async function getUserLists() {
  const { data } = await apiClient.get('/lists');
  return data;
}

export async function createList({ name, icon }) {
  const { data } = await apiClient.post('/lists', { name, icon });
  return data;
}

export async function updateList(listId, { name, icon }) {
  const { data } = await apiClient.patch(`/lists/${listId}`, { name, icon });
  return data;
}

export async function deleteList(listId) {
  const { data } = await apiClient.delete(`/lists/${listId}`);
  return data;
}

export async function getListStudios(listId) {
  const { data } = await apiClient.get(`/lists/${listId}/studios`);
  return data;
}

export async function getStudioListStatus(studioId) {
  const { data } = await apiClient.get(`/studios/${studioId}/list-status`);
  return data;
}

export async function addStudioToLists(studioId, listIds) {
  const { data } = await apiClient.post(`/studios/${studioId}/lists`, { listIds });
  return data;
}

export async function removeStudioFromList(studioId, listId) {
  const { data } = await apiClient.delete(`/studios/${studioId}/lists/${listId}`);
  return data;
}

export async function batchCheckFavorites(studioIds) {
  const { data } = await apiClient.post('/studios/favorites/check', { studioIds });
  return data;
}
