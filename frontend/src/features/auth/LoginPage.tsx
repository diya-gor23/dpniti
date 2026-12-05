import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthProvider';

export function LoginPage() {
  const { signIn, user, error: sessionError } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;

  useEffect(() => {
    if (user) navigate('/dashboard.html', { replace: true });
  }, [navigate, user]);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signIn(username.trim(), password);
      navigate(from || '/dashboard.html', { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Login failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-shell login-panel">
        <p className="eyebrow">PDEU CSE</p>
        <h1>Sign in to DPniti</h1>
        <p className="intro">Use the credentials provided by your administrator.</p>
        <form onSubmit={submit} noValidate>
          <label htmlFor="username">Username</label>
          <input autoComplete="username" id="username" onChange={(event) => setUsername(event.target.value)} required value={username} />
          <label htmlFor="password">Password</label>
          <input autoComplete="current-password" id="password" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} />
          <button disabled={busy} type="submit">{busy ? 'Signing in…' : 'Sign in'}</button>
          <p aria-live="polite" className="error" role="alert">{error || sessionError || ''}</p>
        </form>
      </section>
    </main>
  );
}
