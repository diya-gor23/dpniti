export interface AuthUser {
  name: string;
  username: string;
  role: string;
  allowed_sem?: number | string | null;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  user: AuthUser & { allowedSem?: number | string | null };
}

export function backendUrl(): string {
  const { hostname } = window.location;
  return hostname === 'localhost' || hostname === '127.0.0.1'
    ? 'http://localhost:5000'
    : '';
}

export function chatbotUrl(): string {
  const { hostname } = window.location;
  return hostname === 'localhost' || hostname === '127.0.0.1'
    ? 'http://localhost:5001'
    : '';
}

export async function verifySession(): Promise<AuthUser | null> {
  const response = await fetch(`${backendUrl()}/api/auth/verify`, {
    credentials: 'include',
  });
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) throw new Error('Unable to verify your session.');
  const data = (await response.json()) as { user?: AuthUser };
  return data.user ?? null;
}

export async function login(username: string, password: string): Promise<AuthUser> {
  const response = await fetch(`${backendUrl()}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ username, password }),
  });
  const data = (await response.json()) as Partial<AuthResponse>;
  if (!response.ok || !data.success || !data.user) {
    throw new Error(data.message || 'Login failed.');
  }
  return {
    ...data.user,
    allowed_sem: data.user.allowed_sem ?? data.user.allowedSem ?? null,
  };
}

export async function logoutRequest(): Promise<void> {
  const response = await fetch(`${backendUrl()}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });
  if (!response.ok) throw new Error('Unable to end your session.');
}
