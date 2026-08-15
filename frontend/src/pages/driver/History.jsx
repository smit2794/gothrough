import { useState, useEffect } from 'react';
import api from '../../api/axios';
import DriverHeader from './DriverHeader';
import './DriverHistory.css';

export default function DriverHistory() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter state
  const [filterDate, setFilterDate] = useState('');
  const [filterPlace, setFilterPlace] = useState('');

  const fetchHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (filterDate) params.date = filterDate;
      if (filterPlace) params.place = filterPlace.trim();

      const res = await api.get('/booking/driver-history', { params });
      setBookings(res.data.bookings || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load delivery history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [filterDate, filterPlace]);

  const handleClearFilters = () => {
    setFilterDate('');
    setFilterPlace('');
  };

  return (
    <div>
      <DriverHeader />

      <div className="driver-history-container">
        <h1 className="driver-history-title">Completed Delivery History</h1>
        <p className="driver-history-subtitle">
          Archive of all past parcel shipments delivered and verified by you
        </p>

        {/* Filter Bar */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '1rem',
            marginBottom: '1.5rem',
            display: 'flex',
            gap: '12px',
            alignItems: 'center',
            flexWrap: 'wrap',
            boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>
              Filter Date:
            </label>
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1, minWidth: '180px' }}>
            <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>
              Filter Location / Receiver:
            </label>
            <input
              type="text"
              placeholder="Search stop name or receiver..."
              value={filterPlace}
              onChange={(e) => setFilterPlace(e.target.value)}
              style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
            />
          </div>

          {(filterDate || filterPlace) && (
            <button
              onClick={handleClearFilters}
              style={{
                alignSelf: 'flex-end',
                padding: '7px 14px',
                background: '#f1f5f9',
                color: '#475569',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                fontSize: '0.8125rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Clear Filters
            </button>
          )}
        </div>

        {loading && <p style={{ textAlign: 'center', marginTop: '30px' }}>Loading delivery history...</p>}
        {error && <p style={{ textAlign: 'center', color: '#dc2626', marginTop: '30px' }}>{error}</p>}

        {!loading && !error && bookings.length === 0 && (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
            <p style={{ fontSize: '1.05rem', fontWeight: 600, color: '#374151', marginBottom: '0.5rem' }}>
              No completed deliveries found
            </p>
            <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>
              Parcels verified with receiver OTP will appear here automatically.
            </p>
          </div>
        )}

        {bookings.map((booking) => {
          const journeyDateFormatted = booking.bus?.journeyDate
            ? new Date(booking.bus.journeyDate).toLocaleDateString(undefined, {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })
            : 'N/A';

          return (
            <div key={booking._id} className="history-card-driver">
              <div className="history-card-header">
                <div>
                  <span style={{ fontSize: '1.1rem', fontWeight: 700, color: '#111827' }}>
                    🚌 Bus: {booking.bus?.busNumber || 'N/A'}
                  </span>
                  <span style={{ fontSize: '0.85rem', color: '#6b7280', marginLeft: '10px' }}>
                    ({journeyDateFormatted})
                  </span>
                </div>
                <span className="badge-delivered-success">
                  ✅ DELIVERED
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div style={{ background: '#f5f7fa', padding: '0.875rem 1rem', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#6b7280', marginBottom: '4px' }}>
                    Handover Point (Sender)
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#111827' }}>
                    📍 {booking.handoverStop?.placeName} ({booking.handoverStop?.time})
                  </div>
                </div>

                <div style={{ background: '#f5f7fa', padding: '0.875rem 1rem', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#6b7280', marginBottom: '4px' }}>
                    Collection Point (Receiver)
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#111827' }}>
                    🏁 {booking.collectionStop?.placeName} ({booking.collectionStop?.time})
                  </div>
                </div>

                <div style={{ background: '#f5f7fa', padding: '0.875rem 1rem', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#6b7280', marginBottom: '4px' }}>
                    Sender (Customer)
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#111827' }}>
                    👤 {booking.customer?.name || 'Customer'}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginTop: '2px' }}>
                    📞 {booking.customer?.mobile || 'N/A'}
                  </div>
                </div>

                <div style={{ background: '#f5f7fa', padding: '0.875rem 1rem', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#6b7280', marginBottom: '4px' }}>
                    Receiver
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#111827' }}>
                    📦 {booking.receiverName}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginTop: '2px' }}>
                    📞 {booking.receiverMobile}
                  </div>
                </div>

                <div style={{ background: '#f5f7fa', padding: '0.875rem 1rem', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#6b7280', marginBottom: '4px' }}>
                    Parcel Specification
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#111827' }}>
                    Weight: {booking.parcelWeight} kg | Size: {booking.parcelSize}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginTop: '2px' }}>
                    Type: {booking.parcelType}
                  </div>
                </div>

                <div style={{ background: '#f5f7fa', padding: '0.875rem 1rem', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#6b7280', marginBottom: '4px' }}>
                    Fare Amount
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '1.2rem', color: '#d35400' }}>
                    ₹{booking.fare}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
