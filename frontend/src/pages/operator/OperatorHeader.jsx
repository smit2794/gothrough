import { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import NotificationBell from '../../components/NotificationBell';
import AnnouncementBanner from '../../components/AnnouncementBanner';
import './OperatorHeader.css';

export default function OperatorHeader() {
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
    { to: '/operator/dashboard',    label: 'Dashboard',     exact: true  },
    { to: '/operator/register-bus', label: 'Register Bus',  exact: true  },
    { to: '/operator/my-buses',     label: 'My Buses',      exact: true  },
    { to: '/operator/bus-history',  label: 'Bus History',   exact: true  },
    { to: '/operator/issues',       label: 'Issues',        exact: true  },
    { to: '/operator/drivers',      label: 'Drivers',       exact: true  },
    { to: '/operator/join-requests', label: 'Join Requests', exact: true },
    { to: '/operator/profile',      label: 'Profile',       exact: true  },
    ...(!user?.parentOperator ? [{ to: '/operator/manage-branches', label: 'Manage Branches', exact: true }] : []),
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
            {user?.name ? user.name.charAt(0).toUpperCase() : 'O'}
          </div>
          <div className="hdr__info">
            <span className="hdr__welcome">
              Welcome, <strong>{user?.name || 'Operator'}</strong>
            </span>
            <span className="hdr__role">Bus Operator</span>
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
