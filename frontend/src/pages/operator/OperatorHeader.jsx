import { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import NotificationBell from '../../components/NotificationBell';
import AnnouncementBanner from '../../components/AnnouncementBanner';
import './OperatorHeader.css';

export default function OperatorHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [walletInfo, setWalletInfo] = useState({
    balance: null,
    isLow: false,
    isParent: false,
  });

  useEffect(() => {
    let active = true;
    const fetchWalletSummary = async () => {
      try {
        const res = await api.get('/wallet/my-wallet');
        if (active && res.data) {
          setWalletInfo({
            balance: res.data.balance ?? 0,
            isLow: Boolean(res.data.isLow),
            isParent: Boolean(res.data.isParent),
          });
        }
      } catch {
        // Silent fallback if wallet call fails
      }
    };

    fetchWalletSummary();
    window.addEventListener('wallet-updated', fetchWalletSummary);
    return () => {
      active = false;
      window.removeEventListener('wallet-updated', fetchWalletSummary);
    };
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const closeMenu = () => setMenuOpen(false);

  const links = [
    { to: '/operator/dashboard',     label: 'Dashboard',     exact: true  },
    { to: '/operator/register-bus',  label: 'Register Bus',  exact: true  },
    { to: '/operator/my-buses',      label: 'My Buses',      exact: true  },
    { to: '/operator/bus-history',   label: 'Bus History',   exact: true  },
    { to: '/operator/issues',        label: 'Issues',        exact: true  },
    { to: '/operator/drivers',       label: 'Drivers',       exact: true  },
    { to: '/operator/join-requests', label: 'Join Requests', exact: true },
    { to: '/operator/wallet',        label: 'Wallet',        exact: true, isWallet: true },
    ...(walletInfo.isParent ? [{ to: '/operator/manage-branches', label: 'Manage Branches', exact: true }] : []),
  ];

  const isActive = (link) =>
    link.exact
      ? location.pathname === link.to
      : location.pathname.startsWith(link.to);

  return (
    <header className="op-hdr">
      <AnnouncementBanner />
      <div className="op-hdr__bar">
        {/* ── Left: Brand + Verified Badge ── */}
        <div className="op-hdr__brand-wrap">
          <Link to="/operator/dashboard" className="op-hdr__brand">
            <div className="op-hdr__logo-box">
              🚌
            </div>
            <div className="op-hdr__brand-text">
              <span className="op-hdr__brand-name">{user?.name || 'Gujarat Travels'}</span>
              <span className="op-hdr__brand-sub">Bus Operator</span>
            </div>
          </Link>
          <span className="op-hdr__verified-badge">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              <path d="m9 12 2 2 4-4"/>
            </svg>
            Verified Fleet
          </span>
        </div>

        {/* ── Center: Desktop nav ── */}
        <nav className="op-hdr__nav">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`op-hdr__link${isActive(l) ? ' op-hdr__link--active' : ''}`}
            >
              {l.label}
              {l.isWallet && walletInfo.balance !== null && (
                <span className={`op-hdr__wallet-pill${walletInfo.isLow ? ' op-hdr__wallet-pill--low' : ''}`}>
                  ₹{Number(walletInfo.balance).toLocaleString()}
                </span>
              )}
            </Link>
          ))}
        </nav>

        {/* ── Right: Bell + Avatar + Logout + Hamburger ── */}
        <div className="op-hdr__actions">
          <NotificationBell />
          <Link to="/operator/profile" className="op-hdr__avatar-btn" title="Operator Profile">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
            </svg>
          </Link>
          <button onClick={handleLogout} className="op-hdr__logout-btn" title="Logout">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Logout
          </button>
          <button
            className="op-hdr__burger"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            <span className={`op-hdr__burger-icon${menuOpen ? ' op-hdr__burger-icon--open' : ''}`} />
          </button>
        </div>
      </div>

      {/* ── Mobile Drawer ── */}
      {menuOpen && (
        <nav className="op-hdr__drawer" role="navigation">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`op-hdr__drawer-link${isActive(l) ? ' op-hdr__drawer-link--active' : ''}`}
              onClick={closeMenu}
            >
              <span>{l.label}</span>
              {l.isWallet && walletInfo.balance !== null && (
                <span className={`op-hdr__wallet-pill${walletInfo.isLow ? ' op-hdr__wallet-pill--low' : ''}`}>
                  ₹{Number(walletInfo.balance).toLocaleString()}
                </span>
              )}
            </Link>
          ))}
          <div className="op-hdr__drawer-divider" />
          <button
            className="op-hdr__drawer-logout"
            onClick={() => { closeMenu(); handleLogout(); }}
          >
            🚪 Logout
          </button>
        </nav>
      )}
    </header>
  );
}
