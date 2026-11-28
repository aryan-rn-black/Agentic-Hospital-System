import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const autoDemoLogin = async (role) => {
    try {
      const data = await api.demoLogin(role);
      localStorage.setItem('ahs_token', data.token);
      setUser(data.user);
      return data.user;
    } catch (err) {
      console.error('Demo auto-login error:', err);
    }
  };

  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = localStorage.getItem('ahs_token');
      if (storedToken) {
        try {
          const { user } = await api.getMe();
          setUser(user);
        } catch {
          // Fallback to demo doctor login
          await autoDemoLogin('Doctor');
        }
      } else {
        // Automatically sign in as Doctor for instant full demo experience
        await autoDemoLogin('Doctor');
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  const login = async (email, password) => {
    const data = await api.login(email, password);
    localStorage.setItem('ahs_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const demoLogin = async (role) => {
    setLoading(true);
    try {
      const data = await api.demoLogin(role);
      localStorage.setItem('ahs_token', data.token);
      setUser(data.user);
      return data.user;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('ahs_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, demoLogin, logout, role: user?.role }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
