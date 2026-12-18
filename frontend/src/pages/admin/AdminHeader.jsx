import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import NotificationBell from '../../components/NotificationBell';

export default function AdminHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/adminlogin');
  };

  const links = [
    { to: '/admin', label: 'Dashboard', exact: true },
    { to: '/admin/verify-users', label: 'Verify Operators' },
    { to: '/admin/users', label: 'Users' },
    { to: '/admin/bookings', label: 'Bookings' },
    { to: '/admin/buses', label: 'Buses' },
    { to: '/admin/wallets', label: 'Wallets' },
    { to: '/admin/issues', label: 'Issues' },
    { to: '/admin/complaints', label: 'Complaints' },
    { to: '/admin/settings', label: 'Settings' },
    { to: '/admin/reports', label: 'Reports' },
  ];

  const isActive = (link) =>
    link.exact
      ? location.pathname === link.to
      : location.pathname.startsWith(link.to);

  return (
    <header className="hdr">
      <div className="hdr__bar">
        {/* Left: Avatar + Name */}
        <div className="hdr__user">
          <div className="hdr__avatar" style={{ background: 'linear-gradient(135deg, #ea580c, #c2410c)' }}>
            🛡️
          </div>
          <div className="hdr__info">
            <span className="hdr__welcome">
              Welcome, <strong>{user?.name || 'Admin'}</strong>
            </span>
            <span className="hdr__role" style={{ color: '#fb923c', fontWeight: 800 }}>
              System Admin
            </span>
          </div>
        </div>

        {/* Center: Desktop Navigation */}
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

        {/* Right: NotificationBell + Logout + Burger */}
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

      {/* Mobile Drawer */}
      {menuOpen && (
        <nav className="hdr__drawer" role="navigation">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`hdr__drawer-link${isActive(l) ? ' hdr__drawer-link--active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              {l.label}
            </Link>
          ))}
          <button
            onClick={() => {
              setMenuOpen(false);
              handleLogout();
            }}
            className="hdr__drawer-logout"
          >
            Logout
          </button>
        </nav>
      )}
    </header>
  );
}
