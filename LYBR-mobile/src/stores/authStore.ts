import { create } from 'zustand';
import axios from 'axios';
import { storage } from '../services/storage';
import { apiClient } from '../services/api/client';
import { queryClient } from '../services/queryClient';
import type { User } from '../types/models';

type AuthStatus = 'idle' | 'loading' | 'authenticated';

interface AuthState {
  token: string | null;
  user: User | null;
  status: AuthStatus;
  error: string | null;

  // Actions
  initialize: () => Promise<void>;
  login: (token: string, user: User) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setError: (error: string | null) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  user: null,
  status: 'idle',
  error: null,

  initialize: async () => {
    let token: string | null = null;
    let cachedUser: User | null = null;

    try {
      set({ status: 'loading', error: null });

      token = await storage.getToken();
      cachedUser = await storage.getUser();
      if (!token) {
        set({ status: 'idle', token: null, user: null });
        return;
      }

      // Validate token by fetching current user
      const response = await apiClient.get('/auth/me');
      const user = response.data;

      await storage.setUser(user);
      set({ token, user, status: 'authenticated' });
    } catch (error) {
      const isAuthError =
        axios.isAxiosError(error) &&
        [401, 403].includes(error.response?.status ?? 0);

      if (isAuthError) {
        await storage.clearAll();
        set({ token: null, user: null, status: 'idle', error: null });
        return;
      }

      if (token && cachedUser) {
        set({ token, user: cachedUser, status: 'authenticated', error: null });
        return;
      }

      set({ token: token ?? null, user: cachedUser ?? null, status: 'idle', error: null });
    }
  },

  login: async (token: string, user: User) => {
    queryClient.clear();
    await storage.setToken(token);
    await storage.setUser(user);
    set({ token, user, status: 'authenticated', error: null });
  },

  logout: async () => {
    await storage.clearAll();
    queryClient.clear();
    set({ token: null, user: null, status: 'idle', error: null });
  },

  refreshUser: async () => {
    const { token } = get();
    if (!token) return;

    try {
      const response = await apiClient.get('/auth/me');
      const user = response.data;
      await storage.setUser(user);
      set({ user });
    } catch (error) {
      // Ignore errors, keep existing user data
    }
  },

  setError: (error: string | null) => set({ error }),
}));
