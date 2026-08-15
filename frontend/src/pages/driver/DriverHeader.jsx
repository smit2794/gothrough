import { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import NotificationBell from '../../components/NotificationBell';
import AnnouncementBanner from '../../components/AnnouncementBanner';
import './DriverHeader.css';

export default function DriverHeader() {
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
    { to: '/driver/dashboard',    label: 'Dashboard',    exact: true  },
    { to: '/driver/join-operator', label: 'Join Operator', exact: true },
    { to: '/driver/assigned-bus', label: 'Assigned Bus', exact: false },
    { to: '/driver/history',      label: 'History',      exact: true  },
    { to: '/driver/report-issue', label: 'Report Issue', exact: true  },
    { to: '/driver/profile',      label: 'Profile',      exact: true  },
  ];

  const isActive = (link) =>
    link.exact
      ? location.pathname === link.to
      : location.pathname.startsWith(link.to);

  return (
    <header className="hdr">
      <AnnouncementBanner />
      <div className="hdr__bar">
        {/* ── Left: Avatar + Name ── */}
        <div className="hdr__user">
          <div className="hdr__avatar">
            {user?.name ? user.name.charAt(0).toUpperCase() : 'D'}
          </div>
          <div className="hdr__info">
            <span className="hdr__welcome">
              Welcome, <strong>{user?.name || 'Driver'}</strong>
            </span>
            <span className="hdr__role">Driver</span>
          </div>
        </div>

        {/* ── Center: Desktop nav ── */}
        <nav className="hdr__nav hdr__nav--desktop">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`hdr__link${isActive(l) ? ' hdr__link--active' : ''}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        {/* ── Right: Bell + Logout + Hamburger ── */}
        <div className="hdr__actions">
          <NotificationBell />
          <button onClick={handleLogout} className="hdr__logout">Logout</button>
          <button
            className="hdr__burger"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            <span className={`hdr__burger-icon${menuOpen ? ' hdr__burger-icon--open' : ''}`} />
          </button>
        </div>
      </div>

      {/* ── Mobile Drawer ── */}
      {menuOpen && (
        <nav className="hdr__drawer" role="navigation">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`hdr__drawer-link${isActive(l) ? ' hdr__drawer-link--active' : ''}`}
              onClick={closeMenu}
            >
              {l.label}
            </Link>
          ))}
          <div className="hdr__drawer-divider" />
          <button
            className="hdr__drawer-logout"
            onClick={() => { closeMenu(); handleLogout(); }}
          >
            🚪 Logout
          </button>
        </nav>
      )}
    </header>
  );
}
