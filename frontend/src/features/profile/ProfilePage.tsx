import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import './profile.css';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const name = user?.name || 'User';
  const email = user?.username || 'user@example.com';

  async function onLogout() {
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Unable to log out.');
    }
  }

  return (
    <main className="profile-page">
      <section className="profile-shell">
        <header className="profile-header"><h1>Profile</h1></header>
        <div className="profile-body">
          <div className="profile-card">
            <div className="avatar">{name.charAt(0).toUpperCase()}</div>
            <div className="profile-meta"><h2>{name}</h2><div className="email">{email}</div></div>
          </div>
          <div className="details-grid">
            <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{name}</span></div>
            <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{email}</span></div>
            <div className="detail-row"><span className="detail-label">Role</span><span className="detail-value">{user?.role || 'Logged in'}</span></div>
            <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">Logged in</span></div>
          </div>
          <div className="profile-actions">
            <Link className="profile-action secondary" to="/dashboard">Back to Home</Link>
            <button className="profile-action primary" type="button" onClick={onLogout}>Logout</button>
          </div>
        </div>
      </section>
    </main>
  );
}
