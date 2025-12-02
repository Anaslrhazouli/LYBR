import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: false,
  timeout: 15000,
});

let authToken = localStorage.getItem('token') ?? null;

export const setAuthToken = (token) => {
  authToken = token;
  if (!token) {
    localStorage.removeItem('token');
    return;
  }
  localStorage.setItem('token', token);
};

apiClient.interceptors.request.use((config) => {
  if (authToken) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // allow callers to handle logout when needed
      authToken = null;
    }
    return Promise.reject(error);
  },
);
