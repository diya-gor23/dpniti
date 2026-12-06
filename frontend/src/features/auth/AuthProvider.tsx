import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore, persistUser, type User } from './authStore';

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  refresh: () => Promise<User | null>;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function verifySession(): Promise<User | null> {
  const response = await fetch('/api/auth/verify', { credentials: 'include' });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Unable to verify your session.');
  const result = await response.json() as {
    user?: { name?: string; username?: string; role?: string; allowed_sem?: number | null };
  };
  if (!result.user) return null;

  const user: User = {
    name: result.user.name || '',
    username: result.user.username || '',
    role: result.user.role || '',
    allowedSem: result.user.allowed_sem ?? null,
  };
  persistUser(user);
  return user;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['auth', 'session'],
    queryFn: verifySession,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (data !== undefined) setUser(data);
    else if (isError) setUser(null);
  }, [data, isError, setUser]);

  const refresh = useCallback(async () => {
    const result = await refetch();
    const nextUser = result.data ?? null;
    setUser(nextUser);
    return nextUser;
  }, [setUser]);

  const login = useCallback(async (username: string, password: string) => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ username, password }),
    });
    const result = await response.json() as {
      success?: boolean;
      message?: string;
      user?: { name: string; username: string; role: string; allowedSem?: number | null };
    };
    if (!response.ok || !result.success || !result.user) {
      throw new Error(result.message || 'Login failed.');
    }

    localStorage.removeItem('dpniti_chat_messages');
    const nextUser: User = {
      name: result.user.name,
      username: result.user.username,
      role: result.user.role,
      allowedSem: result.user.allowedSem ?? null,
    };
    persistUser(nextUser);
    setUser(nextUser);
  }, [refetch, setUser]);

  const logout = useCallback(async () => {
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Unable to log out. Please try again.');
    localStorage.clear();
    setUser(null);
  }, [setUser]);

  const value = useMemo(
    () => ({ user, loading: isLoading, refresh, login, logout }),
    [user, isLoading, refresh, login, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
