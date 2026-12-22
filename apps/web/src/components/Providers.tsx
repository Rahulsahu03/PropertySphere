'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: 'OWNER' | 'BROKER' | 'PROSPECTIVE_TENANT' | 'ACTIVE_TENANT' | 'FACILITY_MANAGER' | 'ADMIN';
  phone?: string;
}

interface AuthContextValue {
  user: SessionUser | null;
  loading: boolean;
  setSession: (user: SessionUser | null, accessToken?: string) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  setSession: () => {},
  logout: async () => {},
});

interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

const ToastContext = createContext<{ notify: (message: string, type?: ToastItem['type']) => void }>({
  notify: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export function useToast() {
  return useContext(ToastContext);
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 15_000, retry: 1 },
        },
      })
  );
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, type: ToastItem['type'] = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const setSession = useCallback((nextUser: SessionUser | null, accessToken?: string) => {
    setUser(nextUser);
    if (typeof window !== 'undefined') {
      if (accessToken) {
        window.localStorage.setItem('ps_access_token', accessToken);
      } else if (!nextUser) {
        window.localStorage.removeItem('ps_access_token');
      }
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore logout network failure
    }
    setSession(null);
    queryClient.clear();
  }, [queryClient, setSession]);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? window.localStorage.getItem('ps_access_token') : null;
    if (!token) {
      setLoading(false);
      return;
    }
    apiFetch<SessionUser>('/auth/me')
      .then((u) => setUser(u))
      .catch(() => {
        if (typeof window !== 'undefined') window.localStorage.removeItem('ps_access_token');
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={{ user, loading, setSession, logout }}>
        <ToastContext.Provider value={{ notify }}>
          {children}
          <div aria-live="polite" className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
            {toasts.map((t) => (
              <div
                key={t.id}
                className={`rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg ${
                  t.type === 'error'
                    ? 'bg-red-600'
                    : t.type === 'success'
                      ? 'bg-teal-600'
                      : 'bg-navy-800'
                }`}
              >
                {t.message}
              </div>
            ))}
          </div>
        </ToastContext.Provider>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}
