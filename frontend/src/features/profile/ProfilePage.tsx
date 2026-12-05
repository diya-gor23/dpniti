import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { DetailRow } from '../../shared/DetailRow';
import { PageBackLink } from '../../shared/PageBackLink';

export function ProfilePage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  async function logout(): Promise<void> {
    setError('');
    try {
      await signOut();
      navigate('/login/index.html', { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to end your session.');
    }
  }

  const name = user?.name || 'User';
  const email = user?.username || 'user@example.com';
  return (
    <main className="profile-page">
      <section className="profile-card-react">
        <h1 className="page-title">Profile</h1>
        <div className="profile-head-react">
          <div className="profile-avatar-react">{name.charAt(0).toUpperCase()}</div>
          <div><h2>{name}</h2><p>{email}</p></div>
        </div>
        <div className="profile-details-react">
          <DetailRow label="Name" value={name} />
          <DetailRow label="Email" value={email} />
          <DetailRow label="Status" value="Logged in" />
        </div>
        <div className="profile-actions-react">
          <PageBackLink />
          <button className="profile-logout-btn" onClick={() => void logout()} type="button">Logout</button>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
      </section>
    </main>
  );
}
