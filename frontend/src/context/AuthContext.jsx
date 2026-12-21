import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setUnauthorizedHandler } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [business, setBusiness] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [health, setHealth] = useState({ status: 'ok', aiConfigured: false });
  const [uiLang, setUiLang] = useState('en');

  const clearSession = useCallback(() => {
    setUser(null);
    setBusiness(null);
    setRole(null);
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const [meRes, healthRes] = await Promise.all([
        api.get('/auth/me'),
        api.get('/health').catch(() => ({ data: { status: 'degraded', aiConfigured: false } })),
      ]);
      setUser(meRes.data.user);
      setBusiness(meRes.data.business);
      setRole(meRes.data.role);
      setHealth(healthRes.data);
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    refreshMe();
  }, [clearSession, refreshMe]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    setUser(res.data.user);
    setBusiness(res.data.business);
    setRole(res.data.role);
    const h = await api.get('/health').catch(() => ({ data: { status: 'ok', aiConfigured: false } }));
    setHealth(h.data);
    return res.data;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    setUser(res.data.user);
    setBusiness(res.data.business);
    setRole(res.data.role);
    return res.data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      clearSession();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        business,
        role,
        loading,
        health,
        uiLang,
        setUiLang,
        login,
        register,
        logout,
        refreshMe,
        setBusiness,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
