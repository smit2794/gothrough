import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import DriverHeader from './DriverHeader';
import './AssignedBus.css';

export default function AssignedBus() {
  const navigate = useNavigate();
  const [currentBuses, setCurrentBuses] = useState([]);
  const [upcomingBuses, setUpcomingBuses] = useState([]);
  const [arrivedBuses, setArrivedBuses] = useState([]);
  const [cashSummary, setCashSummary] = useState({ todayCashTotal: 0, allTimeCashTotal: 0, todayBookingsCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAssignedData = async () => {
      setLoading(true);
      setError('');
      try {
        const [busesRes, cashRes] = await Promise.all([
          api.get('/bus/my-assigned-buses'),
          api.get('/booking/driver-cash-summary'),
        ]);
        setCurrentBuses(busesRes.data.current || []);
        setUpcomingBuses(busesRes.data.upcoming || []);
        setArrivedBuses(busesRes.data.arrived || []);
        if (cashRes.data) {
          setCashSummary({
            todayCashTotal: cashRes.data.todayCashTotal || 0,
            allTimeCashTotal: cashRes.data.allTimeCashTotal || 0,
            todayBookingsCount: cashRes.data.todayBookingsCount || 0,
          });
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load assigned buses');
      } finally {
        setLoading(false);
      }
    };

    fetchAssignedData();
  }, []);

  const handleToggleFull = async (busId, currentIsFull) => {
    try {
      const res = await api.patch(`/bus/${busId}/toggle-full`, { isFull: !currentIsFull });
      const updatedBus = res.data.bus;
      const updateList = (list) =>
        list.map((b) => (b._id === busId ? { ...b, isFull: updatedBus.isFull } : b));

      setCurrentBuses((prev) => updateList(prev));
      setUpcomingBuses((prev) => updateList(prev));
      setArrivedBuses((prev) => updateList(prev));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update bus capacity status');
    }
  };

  const handleMarkArrived = async (busId) => {
    if (
      !window.confirm(
        'Confirm this bus has arrived at its final destination? This will mark the journey as completed.'
      )
    ) {
      return;
    }

    try {
      const res = await api.patch(`/bus/${busId}/mark-arrived`);
      const arrivedBus = res.data.bus;
      alert('Bus journey marked as completed!');

      // Move bus from current/upcoming to arrived section with smooth state transition
      setCurrentBuses((prev) => prev.filter((b) => b._id !== busId));
      setUpcomingBuses((prev) => prev.filter((b) => b._id !== busId));
      setArrivedBuses((prev) => [arrivedBus, ...prev.filter((b) => b._id !== busId)]);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to mark bus arrival');
    }
  };

  const renderBusCard = (bus) => {
    const formattedDate = bus.journeyDate
      ? new Date(bus.journeyDate).toLocaleDateString(undefined, {
          weekday: 'short',
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
      : 'N/A';

    const isToday = bus.journeyDate
      ? new Date(bus.journeyDate).toISOString().split('T')[0] === new Date().toISOString().split('T')[0]
      : false;

    return (
      <div key={bus._id} className="driver-bus-card" style={{ transition: 'all 0.25s ease' }}>
        <div className="driver-bus-header">
          <div>
            <div className="driver-bus-number">
              🚌 Bus: {bus.busNumber}{' '}
              {bus.isFull && (
                <span style={{ background: '#fee2e2', color: '#dc2626', fontSize: '0.75rem', fontWeight: 800, padding: '2px 8px', borderRadius: '12px', marginLeft: '6px' }}>
                  BUS FULL
                </span>
              )}
            </div>
            <div className="driver-bus-meta">
              📅 <strong>Journey Date:</strong> {formattedDate} {isToday && <span style={{ color: '#059669', fontWeight: 700 }}>(Today)</span>}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            {bus.driverConfirmedArrival ? (
              <span
                style={{
                  background: '#dcfce7',
                  color: '#166534',
                  border: '1px solid #86efac',
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  padding: '4px 12px',
                  borderRadius: '20px',
                }}
              >
                ✅ Driver-confirmed arrival{bus.arrivalConfirmedAt ? ` at ${new Date(bus.arrivalConfirmedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
              </span>
            ) : (
              <span
                style={{
                  background: bus.status === 'in_progress' ? '#dbeafe' : '#f3f4f6',
                  color: bus.status === 'in_progress' ? '#1e40af' : '#374151',
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  padding: '4px 12px',
                  borderRadius: '20px',
                  textTransform: 'uppercase',
                }}
              >
                {bus.status?.replace(/_/g, ' ')}
              </span>
            )}

            {!bus.driverConfirmedArrival && bus.status !== 'completed' && !bus.cancelledByOperator && (
              <button
                type="button"
                onClick={() => handleMarkArrived(bus._id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #059669, #047857)',
                  color: '#ffffff',
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(5,150,105,0.2)',
                }}
              >
                🏁 Mark Arrived at Destination
              </button>
            )}

            {!bus.driverConfirmedArrival && (
              <button
                type="button"
                onClick={() => handleToggleFull(bus._id, bus.isFull)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: 'none',
                  background: bus.isFull ? '#059669' : '#dc2626',
                  color: '#ffffff',
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {bus.isFull ? '🟢 Mark as Available' : '🔴 Mark as Full'}
              </button>
            )}

            <button
              onClick={() => navigate(`/driver/assigned-bus/${bus._id}`)}
              className="btn-manage-shipments"
            >
              📦 Manage Shipments
            </button>

            {!bus.cancelledByOperator && bus.status !== 'completed' && (
              <button
                type="button"
                onClick={() => navigate('/driver/report-issue', { state: { busId: bus._id } })}
                style={{
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid #fca5a5',
                  background: '#fef2f2',
                  color: '#991b1b',
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                title="Report issue for this bus"
              >
                ⚠️ Report Issue
              </button>
            )}
          </div>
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
  };

  return (
    <div>
      <DriverHeader />

      <div className="assigned-bus-container">
        <h1 className="assigned-bus-title">Assigned Buses</h1>
        <p className="assigned-bus-subtitle">
          Select a bus to view parcel bookings, update shipment statuses, toggle capacity full status, and verify delivery OTPs
        </p>

        {/* Summary Stats Row */}
        {!loading && !error && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '1rem',
              marginBottom: '1.75rem',
            }}
          >
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1rem', boxShadow: '0 2px 6px rgba(0,0,0,0.03)' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '2px' }}>
                Today's Assigned Buses
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#059669' }}>
                {currentBuses.length}
              </div>
            </div>

            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1rem', boxShadow: '0 2px 6px rgba(0,0,0,0.03)' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '2px' }}>
                Upcoming Journeys
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#1d4ed8' }}>
                {upcomingBuses.length}
              </div>
            </div>

            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1rem', boxShadow: '0 2px 6px rgba(0,0,0,0.03)' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '2px' }}>
                Total Active Fleet
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#ea580c' }}>
                {currentBuses.length + upcomingBuses.length}
              </div>
            </div>

            {/* Cash Collected Card */}
            <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '12px', padding: '1rem', boxShadow: '0 2px 6px rgba(0,0,0,0.03)' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#047857', marginBottom: '2px' }}>
                💵 Cash Collected
              </div>
              <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#065f46' }}>
                ₹{cashSummary.todayCashTotal} <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#047857' }}>(Today)</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#047857', marginTop: '2px', fontWeight: 600 }}>
                All-Time: <strong>₹{cashSummary.allTimeCashTotal}</strong>
              </div>
            </div>
          </div>
        )}

        {loading && <p style={{ textAlign: 'center', marginTop: '30px' }}>Loading assigned buses...</p>}
        {error && <p style={{ textAlign: 'center', color: '#dc2626', marginTop: '30px' }}>{error}</p>}

        {!loading && !error && currentBuses.length === 0 && upcomingBuses.length === 0 && arrivedBuses.length === 0 && (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: '#fff', borderRadius: '14px', border: '1px solid #e5e7eb', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🚌📋</div>
            <p style={{ fontSize: '1.05rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.5rem' }}>
              No assigned buses found
            </p>
            <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
              Buses assigned to you by operators will appear here automatically.
            </p>
          </div>
        )}

        {!loading && !error && (
          <>
            {/* Today's Buses Section */}
            <div className="bus-section-title">
              <span>📍 Today's Buses ({currentBuses.length})</span>
            </div>
            {currentBuses.length === 0 ? (
              <p style={{ color: '#6b7280', fontStyle: 'italic', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                No buses assigned for today.
              </p>
            ) : (
              currentBuses.map(renderBusCard)
            )}

            {/* Upcoming Buses Section */}
            <div className="bus-section-title" style={{ marginTop: '2rem' }}>
              <span>📅 Upcoming Buses ({upcomingBuses.length})</span>
            </div>
            {upcomingBuses.length === 0 ? (
              <p style={{ color: '#6b7280', fontStyle: 'italic', fontSize: '0.9rem' }}>
                No upcoming buses assigned.
              </p>
            ) : (
              upcomingBuses.map(renderBusCard)
            )}

            {/* Arrived Today Section (Rendered only if at least one arrived bus exists) */}
            {arrivedBuses.length > 0 && (
              <>
                <div className="bus-section-title" style={{ marginTop: '2rem' }}>
                  <span>🏁 Arrived Today ({arrivedBuses.length})</span>
                </div>
                {arrivedBuses.map(renderBusCard)}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
