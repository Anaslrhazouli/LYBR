import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiClient, setAuthToken } from '../lib/apiClient';
import { queryClient } from '../lib/queryClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(token ? 'loading' : 'idle');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!token) {
      setAuthToken(null);
      setUser(null);
      setStatus('idle');
      return;
    }
    setAuthToken(token);
    setStatus('loading');
    apiClient
      .get('/auth/me')
      .then((res) => {
        setUser(res.data);
        setStatus('authenticated');
        setError(null);
        // Clear cache when user changes to ensure fresh data
        queryClient.clear();
      })
      .catch(() => {
        localStorage.removeItem('token');
        setAuthToken(null);
        setToken(null);
        setUser(null);
        setStatus('idle');
        setError('Session expired, please sign in again.');
      });
  }, [token]);

  const login = (accessToken) => {
    // Clear any stale data from previous user
    queryClient.clear();
    setToken(accessToken);
    setAuthToken(accessToken);
    localStorage.setItem('token', accessToken);
  };

  const logout = () => {
    // Clear all cached data when logging out
    queryClient.clear();
    setToken(null);
    setAuthToken(null);
    setUser(null);
    localStorage.removeItem('token');
    setStatus('idle');
  };

  const refreshUser = async () => {
    if (!token) return;
    try {
      const res = await apiClient.get('/auth/me');
      setUser(res.data);
    } catch {
      // Ignore errors, user data will stay as is
    }
  };

  const value = useMemo(
    () => ({
      token,
      user,
      status,
      error,
      login,
      logout,
      refreshUser,
      refresh: () => setToken((prev) => prev && `${prev}`),
    }),
    [token, user, status, error],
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
