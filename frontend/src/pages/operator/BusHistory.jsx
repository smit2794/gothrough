import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import OperatorHeader from './OperatorHeader';
import './BusHistory.css';

export default function BusHistory() {
  const navigate = useNavigate();
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/bus/history');
        setBuses(res.data.buses || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load completed bus history');
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  return (
    <div>
      <OperatorHeader />

      <div className="bus-history-container">
        <h1 className="bus-history-title">Bus Journey History</h1>
        <p className="bus-history-subtitle">
          Past completed bus journeys and associated parcel delivery records
        </p>

        {loading && <p style={{ textAlign: 'center', marginTop: '30px' }}>Loading bus history...</p>}
        {error && <p style={{ textAlign: 'center', color: '#dc2626', marginTop: '30px' }}>{error}</p>}

        {!loading && !error && buses.length === 0 && (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
            <p style={{ fontSize: '1.05rem', fontWeight: 600, color: '#374151', marginBottom: '0.5rem' }}>
              No completed buses found
            </p>
            <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>
              Buses will appear here automatically once their final stop departure time passes.
            </p>
          </div>
        )}

        {buses.map((bus) => {
          const formattedDate = bus.journeyDate
            ? new Date(bus.journeyDate).toLocaleDateString(undefined, {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })
            : 'N/A';

          const driverInfo = bus.driver
            ? `${bus.driver.name} (${bus.driver.mobile || ''})`
            : 'Unassigned';

          return (
            <div key={bus._id} className="history-bus-card">
              <div className="history-bus-header">
                <div>
                  <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#111827' }}>
                    🚌 Bus: {bus.busNumber}
                  </h2>
                  <span style={{ fontSize: '0.85rem', color: '#6b7280', fontWeight: 500 }}>
                    Date: {formattedDate}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="badge-completed">Completed</span>
                  <span
                    style={{
                      background: bus.driverConfirmedArrival ? '#dcfce7' : '#f1f5f9',
                      color: bus.driverConfirmedArrival ? '#166534' : '#475569',
                      border: `1px solid ${bus.driverConfirmedArrival ? '#86efac' : '#cbd5e1'}`,
                      borderRadius: '20px',
                      padding: '4px 12px',
                      fontSize: '0.8125rem',
                      fontWeight: 700,
                    }}
                  >
                    {bus.driverConfirmedArrival
                      ? `✅ Driver-confirmed arrival${
                          bus.arrivalConfirmedAt
                            ? ` at ${new Date(bus.arrivalConfirmedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                            : ''
                        }`
                      : '⏱ Auto-completed'}
                  </span>
                  <button
                    onClick={() => navigate(`/operator/bus-bookings/${bus._id}`)}
                    style={{
                      padding: '6px 14px',
                      background: '#152238',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    📦 View Bookings
                  </button>
                </div>
              </div>

              <div style={{ fontSize: '0.9rem', marginBottom: '12px' }}>
                <strong>Assigned Driver:</strong>{' '}
                <span style={{ fontWeight: 600, color: bus.driver ? '#10b981' : '#6b7280' }}>
                  {driverInfo}
                </span>
              </div>

              <p style={{ fontWeight: 600, fontSize: '0.875rem', marginBottom: '6px' }}>Route Stops:</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {bus.stops?.map((stop) => (
                  <span
                    key={stop._id}
                    style={{
                      background: '#f0f2f5',
                      border: '1px solid #d1d5db',
                      borderRadius: '20px',
                      padding: '4px 12px',
                      fontSize: '13px',
                    }}
                  >
                    {stop.placeName} ({stop.time}) — {stop.distanceFromStartKm}km
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
