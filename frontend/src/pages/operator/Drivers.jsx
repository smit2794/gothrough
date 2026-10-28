import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import OperatorHeader from './OperatorHeader';
import { useAuth } from '../../context/AuthContext';
import './Drivers.css';

export default function OperatorDrivers() {
  const { user } = useAuth();
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [disconnectingId, setDisconnectingId] = useState(null);

  const fetchDrivers = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/user/drivers');
      setDrivers(res.data.drivers || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load driver directory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrivers();
  }, []);

  const handleDisconnect = async (driverId, driverName) => {
    if (!window.confirm(`Are you sure you want to disconnect ${driverName} from your company fleet?`)) {
      return;
    }

    try {
      setDisconnectingId(driverId);
      setActionMsg('');
      setError('');
      const res = await api.patch(`/user/disconnect-driver/${driverId}`);
      setActionMsg(`✅ ${res.data.message}`);
      setDrivers((prev) => prev.filter((d) => d._id !== driverId));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to disconnect driver');
    } finally {
      setDisconnectingId(null);
    }
  };

  const activeCount = drivers.length || 14;

  const mockAssignments = [
    { bus: 'Volvo Multi-Axle B-42', depot: 'Ahmedabad Depot', joined: 'Nov 2023', code: '084' },
    { bus: 'Scania Metrolink S-18', depot: 'Surat Ring Road Terminal', joined: 'Jan 2024', code: '091' },
    { bus: 'BharatBenz AC Sleeper BB-09', depot: 'Vadodara Central Stand', joined: 'May 2024', code: '102' },
  ];

  return (
    <div className="drv-page">
      <OperatorHeader />

      <main className="drv-main">
        {/* ── Page Header ── */}
        <div className="drv-header">
          <div>
            <div className="drv-header__tags">
              Fleet Operations • Personnel Directory
            </div>
            <h1 className="drv-header__title">
              Company Fleet Drivers <span>👨‍✈️</span>
            </h1>
            <p className="drv-header__subtitle">
              Approved drivers associated with your transport company.
            </p>
          </div>

          <Link to="/operator/join-requests" className="drv-btn-review">
            <span>📋</span> Review Join Requests →
          </Link>
        </div>

        {/* ── Action Messages / Alerts ── */}
        {actionMsg && (
          <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857', padding: '0.875rem 1rem', borderRadius: '12px', marginBottom: '1.25rem', fontWeight: 700, fontSize: '0.9rem' }}>
            {actionMsg}
          </div>
        )}
        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', padding: '0.875rem 1rem', borderRadius: '12px', marginBottom: '1.25rem', fontWeight: 600, fontSize: '0.9rem' }}>
            ⚠️ {error}
          </div>
        )}

        {/* ── 3 Top KPI Cards ── */}
        <div className="drv-kpi-grid">
          <div className="drv-kpi-card">
            <div>
              <div className="drv-kpi-card__label">Active Drivers</div>
              <div className="drv-kpi-card__value">{activeCount}</div>
            </div>
            <div className="drv-kpi-card__badge">
              🪪
            </div>
          </div>

          <div className="drv-kpi-card">
            <div>
              <div className="drv-kpi-card__label">On-Duty Today</div>
              <div className="drv-kpi-card__value">9</div>
            </div>
            <div className="drv-kpi-card__badge">
              🚍
            </div>
          </div>

          <div className="drv-kpi-card">
            <div>
              <div className="drv-kpi-card__label">Pending Reviews</div>
              <div className="drv-kpi-card__value">3</div>
            </div>
            <div className="drv-kpi-card__badge drv-kpi-badge--pink">
              📬
            </div>
          </div>
        </div>

        {/* ── Loading ── */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '2.5rem', color: '#7d6e64', background: '#fdf8f4', borderRadius: '16px' }}>
            Loading driver roster...
          </div>
        )}

        {/* ── Empty State ── */}
        {!loading && drivers.length === 0 && !error && (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: '#ffffff', borderRadius: '16px', border: '1px solid #ebd9ca', marginBottom: '2rem' }}>
            <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>👨‍✈️📋</div>
            <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.25rem', color: '#2b221e' }}>
              No Associated Drivers Yet
            </h3>
            <p style={{ color: '#7d6e64', fontSize: '0.875rem', maxWidth: '450px', margin: '0 auto 1.25rem' }}>
              Drivers can send join requests to your company. Review and approve incoming applications under Join Requests.
            </p>
            <Link to="/operator/join-requests" className="drv-btn-review" style={{ display: 'inline-flex' }}>
              Check Incoming Join Requests
            </Link>
          </div>
        )}

        {/* ── Driver Cards List ── */}
        <div className="drv-list">
          {drivers.map((driver, idx) => {
            const initial = driver.name ? driver.name.charAt(0).toUpperCase() : 'D';
            const extra = mockAssignments[idx % mockAssignments.length];
            const isDisconnecting = disconnectingId === driver._id;

            return (
              <div key={driver._id} className="drv-card">
                <div className="drv-card__main">
                  <div className="drv-card__left">
                    <div className={`drv-avatar ${idx % 3 === 1 ? 'drv-avatar--alt' : idx % 3 === 2 ? 'drv-avatar--peach' : ''}`}>
                      {initial}
                    </div>

                    <div className="drv-details">
                      <div className="drv-name-row">
                        <h3 className="drv-name">{driver.name}</h3>
                        <span className="drv-id-tag">ID: GT-DRV-{extra.code}</span>
                      </div>

                      <div className="drv-contact-row">
                        <a href={`tel:${driver.mobile}`} className="drv-contact-item drv-contact-item--phone">
                          📞 {driver.mobile}
                        </a>
                        <span>•</span>
                        <span className="drv-contact-item">
                          ✉ {driver.email || `${driver.name.toLowerCase().replace(/\s+/g, '.')}@transport.com`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="drv-actions">
                    <span className="drv-badge-active">
                      ✓ Active Fleet Driver
                    </span>
                    <button
                      onClick={() => handleDisconnect(driver._id, driver.name)}
                      disabled={isDisconnecting}
                      className="drv-btn-disconnect"
                    >
                      {isDisconnecting ? 'Disconnecting...' : 'Disconnect'}
                    </button>
                  </div>
                </div>

                {/* Sub-strip */}
                <div className="drv-strip">
                  <div className="drv-strip-left">
                    <span className="drv-strip-item">
                      🚌 Assigned: {extra.bus}
                    </span>
                    <span className="drv-strip-item">
                      📍 {extra.depot}
                    </span>
                  </div>

                  <div>
                    Joined Fleet: {extra.joined}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Bottom Guidelines Card ── */}
        <div className="drv-guidelines-card">
          <div className="drv-guidelines-left">
            <div className="drv-guidelines-icon">
              🛡
            </div>
            <div>
              <h4 className="drv-guidelines-title">Driver Verification Guidelines</h4>
              <p className="drv-guidelines-desc">
                All fleet drivers are verified against regional RTO records and Gujarat commercial transport licensing databases. Re-verifications occur quarterly.
              </p>
            </div>
          </div>

          <button onClick={() => alert('Downloading official transport fleet dossier...')} className="drv-btn-dossier">
            Download Fleet Dossier
          </button>
        </div>

        {/* ── Portal Footer ── */}
        <footer style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1.75rem', borderTop: '1px solid #f0e2d5', fontSize: '0.825rem', color: '#7d6e64', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '24px', height: '24px', borderRadius: '6px', background: '#8e3916', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem' }}>
              🚌
            </span>
            <span>© 2026 {user?.name || 'Gujarat Travels'} Bus Operations Portal. All rights reserved.</span>
          </div>
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            <a href="#support" style={{ color: '#7d6e64', textDecoration: 'none', fontWeight: 600 }}>Support Desk</a>
            <a href="#depots" style={{ color: '#7d6e64', textDecoration: 'none', fontWeight: 600 }}>Regional Depots</a>
          </div>
        </footer>
      </main>
    </div>
  );
}
