import { useState, useEffect } from 'react';
import AdminHeader from './AdminHeader';
import api from '../../api/axios';

export default function AdminBuses() {
  const [buses, setBuses] = useState([]);
  const [operators, setOperators] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [operatorFilter, setOperatorFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOperators = async () => {
    try {
      const res = await api.get('/admin/users?role=operator');
      setOperators(res.data.users || []);
    } catch (err) {}
  };

  const fetchBuses = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/buses', {
        params: { status: statusFilter, operator: operatorFilter },
      });
      setBuses(res.data.buses || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load buses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOperators();
  }, []);

  useEffect(() => {
    fetchBuses();
  }, [statusFilter, operatorFilter]);

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <AdminHeader />

      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '1.75rem 1rem 3rem' }}>
        <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0f172a', margin: '0 0 4px', letterSpacing: '-0.02em' }}>
              Platform-Wide Bus Routes & Journeys
            </h1>
            <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>
              Overview of all registered buses, driver assignments, and live route schedules.
            </p>
          </div>
          <button
            onClick={fetchBuses}
            style={{
              padding: '8px 16px',
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '10px',
              fontSize: '0.8125rem',
              fontWeight: 700,
              color: '#334155',
              cursor: 'pointer',
            }}
          >
            🔄 Refresh Buses
          </button>
        </div>

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', padding: '0.875rem 1rem', borderRadius: '12px', marginBottom: '1.25rem', fontWeight: 600 }}>
            ⚠️ {error}
          </div>
        )}

        {/* Toolbar */}
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.25rem', marginBottom: '1.5rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              padding: '9px 14px',
              border: '1.5px solid #cbd5e1',
              borderRadius: '10px',
              fontSize: '0.875rem',
              background: '#ffffff',
              fontWeight: 600,
            }}
          >
            <option value="all">All Bus Statuses</option>
            <option value="scheduled">Scheduled</option>
            <option value="in_progress">En Route / In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={operatorFilter}
            onChange={(e) => setOperatorFilter(e.target.value)}
            style={{
              padding: '9px 14px',
              border: '1.5px solid #cbd5e1',
              borderRadius: '10px',
              fontSize: '0.875rem',
              background: '#ffffff',
              fontWeight: 600,
            }}
          >
            <option value="all">All Bus Operators</option>
            {operators.map((op) => (
              <option key={op._id} value={op._id}>
                🏢 {op.name}
              </option>
            ))}
          </select>
        </div>

        {/* Buses List */}
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            Loading buses...
          </div>
        ) : buses.length === 0 ? (
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            No buses match the selected filters.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {buses.map((bus) => (
              <div
                key={bus._id}
                style={{
                  background: '#ffffff',
                  border: '1.5px solid #e2e8f0',
                  borderRadius: '16px',
                  padding: '1.5rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.875rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                      <span style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0f172a' }}>
                        🚌 {bus.busNumber}
                      </span>
                      <span
                        style={{
                          padding: '3px 10px',
                          borderRadius: '20px',
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          background: bus.status === 'in_progress' ? '#dbeafe' : bus.status === 'completed' ? '#dcfce7' : bus.status === 'cancelled' ? '#fee2e2' : '#f1f5f9',
                          color: bus.status === 'in_progress' ? '#1e40af' : bus.status === 'completed' ? '#166534' : bus.status === 'cancelled' ? '#991b1b' : '#475569',
                        }}
                      >
                        {bus.status === 'in_progress' ? '⚡ EN ROUTE' : bus.status}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#475569' }}>
                      🏢 <strong>Operator:</strong> {bus.operator?.name || 'N/A'} ({bus.operator?.email || 'N/A'})
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', fontSize: '0.85rem', color: '#475569' }}>
                    <div>👨‍✈️ <strong>Driver:</strong> {bus.driver?.name ? `${bus.driver.name} (📞 ${bus.driver.mobile})` : <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Unassigned</span>}</div>
                    <div style={{ marginTop: '2px' }}>📅 <strong>Journey Date:</strong> {new Date(bus.journeyDate).toLocaleDateString()}</div>
                  </div>
                </div>

                {/* Stops Timeline Chip List */}
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b', marginBottom: '8px' }}>
                    Route Stops ({bus.stops?.length || 0} stops):
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    {bus.stops?.map((stop, sIdx) => (
                      <div
                        key={stop._id || sIdx}
                        style={{
                          background: '#f8fafc',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          padding: '4px 10px',
                          fontSize: '0.8125rem',
                          fontWeight: 600,
                          color: '#1e293b',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <span>{sIdx + 1}. 📍 {stop.placeName}</span>
                        <span style={{ fontSize: '0.725rem', color: '#64748b' }}>⏱ {stop.time}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
