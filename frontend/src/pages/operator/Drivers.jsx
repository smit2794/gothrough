import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import OperatorHeader from './OperatorHeader';

export default function OperatorDrivers() {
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

  return (
    <div>
      <OperatorHeader />

      <div style={{ maxWidth: '850px', margin: '30px auto', padding: '0 1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#111827', margin: '0 0 0.25rem' }}>
              Company Fleet Drivers 👨‍✈️
            </h1>
            <p style={{ color: '#6b7280', fontSize: '0.9375rem', margin: 0 }}>
              Approved drivers associated with your transport company.
            </p>
          </div>

          <Link
            to="/operator/join-requests"
            style={{
              padding: '9px 18px',
              background: '#0f172a',
              color: '#ffffff',
              borderRadius: '10px',
              fontWeight: 800,
              fontSize: '0.875rem',
              textDecoration: 'none',
            }}
          >
            📬 Review Join Requests →
          </Link>
        </div>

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

        {loading && <p style={{ textAlign: 'center', marginTop: '40px', color: '#64748b' }}>Loading driver directory...</p>}

        {!loading && drivers.length === 0 && (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: '#fff', borderRadius: '16px', border: '1px solid #e5e7eb', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
            <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>👨‍✈️📋</div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#111827', marginBottom: '0.5rem' }}>
              No Associated Drivers Yet
            </h2>
            <p style={{ color: '#6b7280', fontSize: '0.9rem', maxWidth: '450px', margin: '0 auto 1.25rem' }}>
              Drivers can send join requests to your company. Review and approve incoming applications under Join Requests.
            </p>
            <Link
              to="/operator/join-requests"
              style={{
                display: 'inline-block',
                padding: '9px 20px',
                background: '#ea580c',
                color: '#ffffff',
                borderRadius: '10px',
                fontWeight: 800,
                fontSize: '0.875rem',
                textDecoration: 'none',
              }}
            >
              Check Incoming Join Requests
            </Link>
          </div>
        )}

        {drivers.map((driver) => (
          <div
            key={driver._id}
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '14px',
              padding: '1.25rem 1.5rem',
              marginBottom: '1rem',
              display: 'flex',
              justify: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
              boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div
                style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #152238, #1e293b)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justify: 'center',
                  fontWeight: 900,
                  fontSize: '1.2rem',
                }}
              >
                {driver.name ? driver.name.charAt(0).toUpperCase() : 'D'}
              </div>

              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  {driver.name}
                </h3>
                <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '2px' }}>
                  <a href={`tel:${driver.mobile}`} style={{ color: '#0284c7', textDecoration: 'none', fontWeight: 700 }}>
                    📞 {driver.mobile || 'No Mobile'}
                  </a>
                  {driver.email && <span style={{ marginLeft: '10px' }}>✉️ {driver.email}</span>}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span
                style={{
                  background: '#f0fdf4',
                  color: '#166534',
                  border: '1px solid #bbf7d0',
                  padding: '4px 14px',
                  borderRadius: '20px',
                  fontSize: '0.8125rem',
                  fontWeight: 800,
                }}
              >
                ✓ Active Fleet Driver
              </span>
              <button
                onClick={() => handleDisconnect(driver._id, driver.name)}
                disabled={disconnectingId === driver._id}
                style={{
                  padding: '6px 14px',
                  background: '#fef2f2',
                  color: '#dc2626',
                  border: '1px solid #fca5a5',
                  borderRadius: '10px',
                  fontSize: '0.8125rem',
                  fontWeight: 800,
                  cursor: disconnectingId === driver._id ? 'not-allowed' : 'pointer',
                  opacity: disconnectingId === driver._id ? 0.6 : 1,
                }}
              >
                Disconnect
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
