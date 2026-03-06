import { createContext, useContext, useCallback, useEffect, useMemo, useState } from 'react';
import { apiClient } from '../lib/apiClient';
import { queryClient } from '../lib/queryClient';
import { setToken, clearToken } from '../lib/tokenStorage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);

  const fetchUser = useCallback(async () => {
    try {
      const res = await apiClient.get('/auth/me');
      setUser(res.data);
      setStatus('authenticated');
      setError(null);
      queryClient.clear();
    } catch {
      setUser(null);
      setStatus('idle');
    }
  }, []);

  // On mount: clean up legacy localStorage token and check cookie
  useEffect(() => {
    localStorage.removeItem('token');
    fetchUser();
  }, [fetchUser]);

  const login = useCallback(async (accessToken) => {
    if (accessToken) {
      setToken(accessToken);
    }
    queryClient.clear();
    setStatus('loading');
    await fetchUser();
  }, [fetchUser]);

  const logout = useCallback(async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore errors — clear local state regardless
    }
    clearToken();
    queryClient.clear();
    setUser(null);
    setStatus('idle');
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiClient.get('/auth/me');
      setUser(res.data);
    } catch {
      // Ignore
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      error,
      login,
      logout,
      refreshUser,
      refresh: fetchUser,
    }),
    [user, status, error, login, logout, refreshUser, fetchUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
