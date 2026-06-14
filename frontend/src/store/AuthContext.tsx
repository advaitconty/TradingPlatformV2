/**
 * Auth context using React Context API.
 * Manages authentication state (tokens, user email, login/logout).
 */

import React, { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import client from '../api/client';

interface AuthState {
  isAuthenticated: boolean;
  email: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    () => !!localStorage.getItem('access_token')
  );
  const [email, setEmail] = useState<string | null>(
    () => localStorage.getItem('user_email')
  );

  const login = useCallback(async (email: string, password: string) => {
    const { data } = await client.post('/auth/login', { email, password });
    localStorage.setItem('access_token', data.access_token);
    localStorage.setItem('refresh_token', data.refresh_token);
    localStorage.setItem('user_email', email);
    setIsAuthenticated(true);
    setEmail(email);
  }, []);

  const register = useCallback(async (email: string, password: string) => {
    const { data } = await client.post('/auth/register', { email, password });
    localStorage.setItem('access_token', data.access_token);
    localStorage.setItem('refresh_token', data.refresh_token);
    localStorage.setItem('user_email', email);
    setIsAuthenticated(true);
    setEmail(email);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_email');
    setIsAuthenticated(false);
    setEmail(null);
  }, []);

  return (
    <AuthContext.Provider value={{ isAuthenticated, email, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
