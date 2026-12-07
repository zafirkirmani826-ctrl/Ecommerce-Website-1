'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { store } from '@/lib/store';
import { apiSlice } from '@/lib/apiSlice';

const AuthContext = createContext(null);

// Auth state ab RTK Query endpoints ke zariye manage hota hai
// (login/signup/me mutations+queries dispatch kar ke), token localStorage mein rehta hai.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) { setUser(null); setLoading(false); return; }
    try {
      const data = await store.dispatch(apiSlice.endpoints.getMe.initiate(undefined, { forceRefetch: true })).unwrap();
      setUser(data.user);
    } catch (e) {
      localStorage.removeItem('token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const login = useCallback(async (email, password) => {
    const data = await store.dispatch(apiSlice.endpoints.login.initiate({ email, password })).unwrap();
    localStorage.setItem('token', data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const signup = useCallback(async (payload) => {
    const data = await store.dispatch(apiSlice.endpoints.signup.initiate(payload)).unwrap();
    localStorage.setItem('token', data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
