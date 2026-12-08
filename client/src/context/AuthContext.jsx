import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      try {
        const res = await api.get('/auth/me');
        if (active) {
          setOrganization(res.data.organization);
        }
      } catch {
        if (active) {
          setOrganization(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadSession();
    return () => {
      active = false;
    };
  }, []);

  async function signup(formData) {
    const res = await api.post('/auth/signup', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    setOrganization(res.data.organization);
    return res.data;
  }

  async function login(credentials) {
    const res = await api.post('/auth/login', credentials);
    setOrganization(res.data.organization);
    return res.data;
  }

  async function logout() {
    await api.post('/auth/logout');
    setOrganization(null);
  }

  return (
    <AuthContext.Provider value={{ organization, loading, signup, login, logout }}>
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
