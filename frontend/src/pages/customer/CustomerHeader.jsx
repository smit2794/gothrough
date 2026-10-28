import { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import NotificationBell from '../../components/NotificationBell';
import AnnouncementBanner from '../../components/AnnouncementBanner';
import './CustomerHeader.css';

export default function CustomerHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const closeMenu = () => setMenuOpen(false);

  const links = [
    { to: '/customer/dashboard',   label: 'Dashboard',   exact: true },
    { to: '/customer/my-bookings', label: 'My Bookings', exact: true },
    { to: '/customer/complaints',  label: 'Complaints',  exact: true },
    { to: '/customer/profile',     label: 'Profile',     exact: true },
  ];

  const isActive = (link) =>
    link.exact
      ? location.pathname === link.to
      : location.pathname.startsWith(link.to);

  return (
    <header className="c-hdr">
      <AnnouncementBanner />
      <div className="c-hdr__bar">
        {/* ── Left: Avatar + User Salutation ── */}
        <Link to="/customer/dashboard" className="c-hdr__user">
          <div className="c-hdr__avatar">
            {user?.name ? user.name.charAt(0).toUpperCase() : 'C'}
          </div>
          <div className="c-hdr__info">
            <span className="c-hdr__welcome">
              Welcome, {user?.name || 'cus'}
            </span>
            <span className="c-hdr__role">CUSTOMER</span>
          </div>
        </Link>

        {/* ── Center: Floating Pill Navigation ── */}
        <nav className="c-hdr__nav-pill">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`c-hdr__link${isActive(l) ? ' c-hdr__link--active' : ''}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        {/* ── Right: Bell + Logout + Hamburger ── */}
        <div className="c-hdr__actions">
          <NotificationBell />
          <button onClick={handleLogout} className="c-hdr__logout-btn" title="Logout">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Logout
          </button>
          <button
            className="c-hdr__burger"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            <span className={`c-hdr__burger-icon${menuOpen ? ' c-hdr__burger-icon--open' : ''}`} />
          </button>
        </div>
      </div>

      {/* ── Mobile Drawer ── */}
      {menuOpen && (
        <nav className="c-hdr__drawer" role="navigation">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`c-hdr__drawer-link${isActive(l) ? ' c-hdr__drawer-link--active' : ''}`}
              onClick={closeMenu}
            >
              {l.label}
            </Link>
          ))}
          <div className="c-hdr__drawer-divider" />
          <button
            className="c-hdr__drawer-logout"
            onClick={() => { closeMenu(); handleLogout(); }}
          >
            🚪 Logout
          </button>
        </nav>
      )}
    </header>
  );
}
