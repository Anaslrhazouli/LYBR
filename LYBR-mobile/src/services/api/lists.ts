import { apiClient } from './client';

export const toggleFavorite = async (studioId: string) => {
  const { data } = await apiClient.post(`/studios/${studioId}/favorite`);
  return data;
};

export const getUserLists = async () => {
  const { data } = await apiClient.get('/lists');
  return data;
};

export const createList = async (payload: { name: string; icon?: string }) => {
  const { data } = await apiClient.post('/lists', payload);
  return data;
};

export const updateList = async (listId: string, payload: { name?: string; icon?: string }) => {
  const { data } = await apiClient.patch(`/lists/${listId}`, payload);
  return data;
};

export const deleteList = async (listId: string) => {
  const { data } = await apiClient.delete(`/lists/${listId}`);
  return data;
};

export const getListStudios = async (listId: string) => {
  const { data } = await apiClient.get(`/lists/${listId}/studios`);
  return data;
};

export const getStudioListStatus = async (studioId: string) => {
  const { data } = await apiClient.get(`/studios/${studioId}/list-status`);
  return data;
};

export const addStudioToLists = async (studioId: string, listIds: string[]) => {
  const { data } = await apiClient.post(`/studios/${studioId}/lists`, { listIds });
  return data;
};

export const removeStudioFromList = async (studioId: string, listId: string) => {
  const { data } = await apiClient.delete(`/studios/${studioId}/lists/${listId}`);
  return data;
};

export const batchCheckFavorites = async (studioIds: string[]): Promise<Record<string, boolean>> => {
  const { data } = await apiClient.post('/studios/favorites/check', { studioIds });
  return data;
};
