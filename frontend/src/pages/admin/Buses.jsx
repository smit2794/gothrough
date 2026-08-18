import { useState, useEffect } from 'react';
import AdminHeader from './AdminHeader';
import api from '../../api/axios';
import { formatOperatorDisplayName } from '../../utils/formatOperatorName';

export default function AdminBuses() {
  const [groups, setGroups] = useState([]);
  const [operators, setOperators] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [operatorFilter, setOperatorFilter] = useState('all');
  const [busNumberFilter, setBusNumberFilter] = useState('');
  const [placeFilter, setPlaceFilter] = useState('');
  const [expandedMap, setExpandedMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOperators = async () => {
    try {
      const res = await api.get('/admin/users?role=operator');
      // Format dropdown display using helper
      const fetchedOperators = res.data.users || [];
      setOperators(fetchedOperators);
    } catch (err) {}
  };

  const fetchBuses = async () => {
    try {
      setLoading(true);
      setError('');
      const params = {
        status: statusFilter,
        operator: operatorFilter,
      };
      if (busNumberFilter.trim()) params.busNumber = busNumberFilter.trim();
      if (placeFilter.trim()) params.place = placeFilter.trim();

      const res = await api.get('/admin/buses', { params });
      setGroups(res.data.groups || []);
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
    const delay = setTimeout(() => {
      fetchBuses();
    }, 300);
    return () => clearTimeout(delay);
  }, [statusFilter, operatorFilter, busNumberFilter, placeFilter]);

  const toggleExpand = (busNumber) => {
    setExpandedMap((prev) => ({
      ...prev,
      [busNumber]: !prev[busNumber],
    }));
  };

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
              Grouped overview of all registered bus numbers, operator parent/branch accounts, and scheduled routes.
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
          <input
            type="text"
            placeholder="🔍 Filter Bus Number (e.g. BP-102)..."
            value={busNumberFilter}
            onChange={(e) => setBusNumberFilter(e.target.value)}
            style={{
              padding: '9px 14px',
              border: '1.5px solid #cbd5e1',
              borderRadius: '10px',
              fontSize: '0.875rem',
              background: '#ffffff',
              fontWeight: 600,
              minWidth: '220px',
              flex: '1',
            }}
          />

          <input
            type="text"
            placeholder="📍 Filter Stop / Place..."
            value={placeFilter}
            onChange={(e) => setPlaceFilter(e.target.value)}
            style={{
              padding: '9px 14px',
              border: '1.5px solid #cbd5e1',
              borderRadius: '10px',
              fontSize: '0.875rem',
              background: '#ffffff',
              fontWeight: 600,
              minWidth: '180px',
              flex: '1',
            }}
          />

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
                🏢 {formatOperatorDisplayName(op)}
              </option>
            ))}
          </select>
        </div>

        {/* Grouped Buses List */}
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            Loading platform buses...
          </div>
        ) : groups.length === 0 ? (
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            No buses match the selected filters.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {groups.map((group) => {
              const journeys = group.journeys || [];
              const isExpanded = expandedMap[group.busNumber];
              const routePreview = journeys[0]?.stops?.map((s) => s.placeName).join(' → ') || '—';

              let activeCount = 0, upcomingCount = 0, completedCount = 0, cancelledCount = 0;
              journeys.forEach((b) => {
                if (b.cancelledByOperator) cancelledCount++;
                else if (b.status === 'completed') completedCount++;
                else if (b.status === 'in_progress') activeCount++;
                else upcomingCount++;
              });

              return (
                <div
                  key={group.busNumber}
                  style={{
                    background: '#ffffff',
                    border: '1.5px solid #e2e8f0',
                    borderRadius: '16px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                    overflow: 'hidden',
                  }}
                >
                  {/* Group Header */}
                  <div
                    onClick={() => toggleExpand(group.busNumber)}
                    style={{
                      padding: '1.25rem 1.5rem',
                      background: '#ffffff',
                      display: 'flex',
                      justify: 'space-between',
                      alignItems: 'center',
                      cursor: 'pointer',
                      userSelect: 'none',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ fontSize: '1.75rem' }}>🚌</span>
                      <div>
                        <h2 style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0f172a', margin: 0 }}>
                          {group.busNumber}
                        </h2>
                        <p style={{ fontSize: '0.875rem', color: '#64748b', margin: '2px 0 0', fontWeight: 500 }}>
                          {routePreview}
                        </p>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {activeCount > 0 && (
                          <span style={{ background: '#dbeafe', color: '#1e40af', border: '1px solid #bfdbfe', borderRadius: '20px', padding: '3px 10px', fontSize: '0.75rem', fontWeight: 800 }}>
                            {activeCount} Active
                          </span>
                        )}
                        {upcomingCount > 0 && (
                          <span style={{ background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0', borderRadius: '20px', padding: '3px 10px', fontSize: '0.75rem', fontWeight: 800 }}>
                            {upcomingCount} Scheduled
                          </span>
                        )}
                        {completedCount > 0 && (
                          <span style={{ background: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '20px', padding: '3px 10px', fontSize: '0.75rem', fontWeight: 800 }}>
                            {completedCount} Completed
                          </span>
                        )}
                        {cancelledCount > 0 && (
                          <span style={{ background: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5', borderRadius: '20px', padding: '3px 10px', fontSize: '0.75rem', fontWeight: 800 }}>
                            {cancelledCount} Cancelled
                          </span>
                        )}
                      </div>

                      <span style={{ fontSize: '1.1rem', color: '#64748b', fontWeight: 800 }}>
                        {isExpanded ? '▲' : '▼'}
                      </span>
                    </div>
                  </div>

                  {/* Expanded Journeys Body */}
                  {isExpanded && (
                    <div style={{ padding: '0 1.5rem 1.5rem', borderTop: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: '1rem', background: '#fafafa' }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b', marginTop: '1rem' }}>
                        Registered Journeys ({journeys.length}):
                      </div>

                      {journeys.map((bus) => (
                        <div
                          key={bus._id}
                          style={{
                            background: '#ffffff',
                            border: '1px solid #e2e8f0',
                            borderRadius: '14px',
                            padding: '1.25rem',
                            boxShadow: '0 1px 4px rgba(0,0,0,0.02)',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '0.875rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem' }}>
                            <div>
                              <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a', marginBottom: '4px' }}>
                                🏢 <strong>Operator:</strong> {formatOperatorDisplayName(bus.operator)}
                              </div>
                              <div style={{ fontSize: '0.8125rem', color: '#64748b' }}>
                                📧 {bus.operator?.email || 'N/A'} {bus.operator?.mobile ? `· 📞 ${bus.operator.mobile}` : ''}
                              </div>
                            </div>

                            <div style={{ textAlign: 'right', fontSize: '0.85rem', color: '#475569' }}>
                              <span
                                style={{
                                  padding: '3px 10px',
                                  borderRadius: '20px',
                                  fontSize: '0.725rem',
                                  fontWeight: 800,
                                  textTransform: 'uppercase',
                                  background: bus.status === 'in_progress' ? '#dbeafe' : bus.status === 'completed' ? '#dcfce7' : bus.status === 'cancelled' ? '#fee2e2' : '#f1f5f9',
                                  color: bus.status === 'in_progress' ? '#1e40af' : bus.status === 'completed' ? '#166534' : bus.status === 'cancelled' ? '#991b1b' : '#475569',
                                  display: 'inline-block',
                                  marginBottom: '6px',
                                }}
                              >
                                {bus.status === 'in_progress' ? '⚡ EN ROUTE' : bus.status}
                              </span>
                              <div>📅 <strong>Journey Date:</strong> {new Date(bus.journeyDate).toLocaleDateString()}</div>
                              <div>👨‍✈️ <strong>Driver:</strong> {bus.driver?.name ? `${bus.driver.name} (${bus.driver.mobile || 'No Phone'})` : <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Unassigned</span>}</div>
                            </div>
                          </div>

                          {/* Stops */}
                          <div>
                            <div style={{ fontSize: '0.725rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b', marginBottom: '6px' }}>
                              Route Stops ({bus.stops?.length || 0}):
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
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
