import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { api } from '../api/client';
import { User, Role } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  hasAccess: (allowedRoles: Role[]) => boolean;
}

interface TokenPayload {
  exp: number;
  sub: string;
  role: Role;
}

interface LoginResponse {
  access_token: string;
  user: User;
}

interface RefreshResponse {
  access_token: string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function parseToken(token: string): TokenPayload | null {
  try {
    const payload: TokenPayload = JSON.parse(atob(token.split('.')[1]));
    return payload;
  } catch {
    return null;
  }
}

function getInitialState(): AuthState {
  const token   = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');
  if (token && userStr) {
    const parsed = parseToken(token);
    if (parsed && parsed.exp * 1000 > Date.now()) {
      const user: User = JSON.parse(userStr);
      return { user, token, isAuthenticated: true };
    }
  }
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  return { user: null, token: null, isAuthenticated: false };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(getInitialState);

  useEffect(() => {
    if (!state.token) return;
    const parsed = parseToken(state.token);
    if (!parsed) return;
    const refreshIn = parsed.exp * 1000 - Date.now() - 60000;
    if (refreshIn <= 0) return;
    const timer = setTimeout(async () => {
      try {
        const data: RefreshResponse = await api.post('/auth/refresh', {});
        localStorage.setItem('token', data.access_token);
        setState(prev => ({ ...prev, token: data.access_token }));
      } catch { /* silent */ }
    }, refreshIn);
    return () => clearTimeout(timer);
  }, [state.token]);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    const data: LoginResponse = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', data.access_token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setState({ user: data.user, token: data.access_token, isAuthenticated: true });
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    if (localStorage.getItem('token')) {
      try {
        await api.post('/auth/logout', {});
      } catch {
        // Keep logout resilient even if the backend is unavailable.
      }
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setState({ user: null, token: null, isAuthenticated: false });
  }, []);

  const hasAccess = useCallback((allowedRoles: Role[]): boolean => {
    return state.user ? allowedRoles.includes(state.user.role) : false;
  }, [state.user]);

  return (
    <AuthContext.Provider value={{ ...state, login, logout, hasAccess }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
