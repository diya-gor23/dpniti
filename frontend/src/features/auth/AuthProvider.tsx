import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { login, logoutRequest, verifySession, type AuthUser } from './auth-api';
import { clearChatHistory } from '../chat/chat-store';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function storeDisplayFields(user: AuthUser | null): void {
  if (!user) {
    for (const key of ['userName', 'userEmail', 'role', 'allowedSem']) {
      localStorage.removeItem(key);
    }
    return;
  }
  localStorage.setItem('userName', user.name);
  localStorage.setItem('userEmail', user.username);
  localStorage.setItem('role', user.role);
  localStorage.setItem('allowedSem', String(user.allowed_sem ?? ''));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    verifySession()
      .then((session) => {
        if (!active) return;
        setUser(session);
        storeDisplayFields(session);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : 'Unable to verify your session.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (username: string, password: string) => {
    setError(null);
    const signedInUser = await login(username, password);
    clearChatHistory();
    storeDisplayFields(signedInUser);
    setUser(signedInUser);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      localStorage.clear();
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, error, signIn, signOut }),
    [user, loading, error, signIn, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
