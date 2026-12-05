import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

interface SiteNavProps {
  active?: 'about' | 'contact';
  showProfile?: boolean;
}

export function SiteNav({ active, showProfile = true }: SiteNavProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 100);
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav className={`navbar${scrolled ? ' scrolled' : ''}`}>
      <div className="nav-container">
        <Link className="nav-logo" to="/dashboard.html">
          <img src="/images/extra/pdeu.png" alt="PDEU Logo" />
          <span className="logo-text">PDEU</span>
        </Link>
        <div className={`nav-menu${menuOpen ? ' active' : ''}`}>
          <Link className="nav-link" onClick={() => setMenuOpen(false)} to="/dashboard.html#home">Home</Link>
          <Link className={`nav-link${active === 'about' ? ' active' : ''}`} onClick={() => setMenuOpen(false)} to="/about-us.html">About Us</Link>
          <Link className={`nav-link${active === 'contact' ? ' active' : ''}`} onClick={() => setMenuOpen(false)} to="/contact-us.html">Contact Us</Link>
          {showProfile && (
            <Link aria-label="Open profile page" className="nav-link profile-btn" to="/profile.html">
              <svg className="profile-icon" viewBox="0 0 24 24" width="24" height="24" stroke="white" strokeWidth="2" fill="none">
                <circle cx="12" cy="8" r="5" />
                <path d="M 3 20 Q 3 15 12 15 Q 21 15 21 20" />
              </svg>
            </Link>
          )}
        </div>
        <button
          aria-expanded={menuOpen}
          aria-label="Toggle navigation"
          className={`hamburger${menuOpen ? ' active' : ''}`}
          onClick={() => setMenuOpen((open) => !open)}
          type="button"
        >
          <span /><span /><span />
        </button>
      </div>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-content">
          <p>© 2026 PDEU. All rights reserved.</p>
          <div className="footer-links">
            <Link to="/about-us.html">About</Link>
            <Link to="/contact-us.html">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
