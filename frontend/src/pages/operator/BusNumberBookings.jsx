import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import OperatorHeader from './OperatorHeader';

export default function BusNumberBookings() {
  const { busNumber } = useParams();
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filterDate, setFilterDate] = useState('');
  const [filterPlace, setFilterPlace] = useState('');

  useEffect(() => {
    const fetchBookings = async () => {
      setLoading(true);
      setError('');
      try {
        const params = {};
        if (filterDate) params.date = filterDate;
        if (filterPlace) params.place = filterPlace.trim();

        const res = await api.get(`/booking/bus-number/${busNumber}`, { params });
        setBookings(res.data.bookings || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load bookings for this bus number');
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, [busNumber, filterDate, filterPlace]);

  const handleClearFilters = () => {
    setFilterDate('');
    setFilterPlace('');
  };

  const handleExportCSV = () => {
    if (bookings.length === 0) return;
    const headers = [
      'Booking ID',
      'Journey Date',
      'Customer Name',
      'Customer Mobile',
      'Receiver Name',
      'Receiver Mobile',
      'Pickup Stop',
      'Collection Stop',
      'Fare (INR)',
      'Payment Status',
      'Payment Method',
      'Delivery Status',
    ];

    const rows = bookings.map((b) => [
      b._id,
      b.bus?.journeyDate ? new Date(b.bus.journeyDate).toISOString().split('T')[0] : 'N/A',
      `"${b.customer?.name || ''}"`,
      b.customer?.mobile || '',
      `"${b.receiverName || ''}"`,
      b.receiverMobile || '',
      `"${b.handoverStop?.placeName || ''}"`,
      `"${b.collectionStop?.placeName || ''}"`,
      b.fare,
      b.paymentStatus,
      b.paymentMethod || 'online',
      b.status,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `bus_${busNumber}_bookings_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div>
      <OperatorHeader />

      <div style={{ maxWidth: '1000px', margin: '30px auto', padding: '0 1rem' }}>
        <button
          onClick={() => navigate('/operator/my-buses')}
          style={{
            background: 'none',
            border: 'none',
            color: '#ea580c',
            fontWeight: 700,
            cursor: 'pointer',
            marginBottom: '1rem',
            fontSize: '0.9rem',
          }}
        >
          ← Back to My Buses
        </button>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#111827', margin: 0 }}>
              📦 Parcel Bookings — Bus {busNumber}
            </h1>
            <p style={{ color: '#6b7280', fontSize: '0.9375rem', margin: '4px 0 0' }}>
              Showing all customer parcel bookings registered across all journey dates for bus {busNumber}
            </p>
          </div>

          {bookings.length > 0 && (
            <button
              onClick={handleExportCSV}
              style={{
                padding: '8px 16px',
                background: '#059669',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 800,
                fontSize: '0.875rem',
                cursor: 'pointer',
              }}
            >
              📊 Export Bookings CSV
            </button>
          )}
        </div>

        {/* Standardized Filter Bar */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            padding: '1.25rem',
            marginBottom: '1.5rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ fontWeight: 800, fontSize: '0.875rem', color: '#334155', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            🔍 Filter Bookings by Date or Stop:
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', alignItems: 'end' }}>
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', display: 'block', marginBottom: '4px' }}>
                Journey Date
              </label>
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', display: 'block', marginBottom: '4px' }}>
                Pickup or Delivery City
              </label>
              <input
                type="text"
                placeholder="e.g. Anand, Vadodara"
                value={filterPlace}
                onChange={(e) => setFilterPlace(e.target.value)}
                style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
              />
            </div>

            {(filterDate || filterPlace) && (
              <div>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    background: '#f1f5f9',
                    color: '#334155',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    fontWeight: 700,
                    fontSize: '0.8125rem',
                    cursor: 'pointer',
                  }}
                >
                  Clear Filters
                </button>
              </div>
            )}
          </div>
        </div>

        {loading && <p style={{ textAlign: 'center', marginTop: '30px' }}>Loading bus bookings...</p>}
        {error && <p style={{ textAlign: 'center', color: '#dc2626', marginTop: '30px' }}>{error}</p>}

        {!loading && !error && bookings.length === 0 && (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: '#fff', borderRadius: '14px', border: '1px solid #e5e7eb', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📦📋</div>
            <p style={{ fontSize: '1.05rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.5rem' }}>
              No bookings found for bus {busNumber}
            </p>
            <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
              {filterDate || filterPlace
                ? 'No bookings match your current filter criteria.'
                : 'No customer parcel bookings registered for this bus number yet.'}
            </p>
          </div>
        )}

        {bookings.map((booking) => {
          const isPaid = booking.paymentStatus === 'paid';
          const isCash = booking.paymentMethod === 'cash';
          const isCancelled = booking.status === 'cancelled';

          const formattedJourneyDate = booking.bus?.journeyDate
            ? new Date(booking.bus.journeyDate).toLocaleDateString(undefined, {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })
            : 'N/A';

          return (
            <div
              key={booking._id}
              style={{
                background: isCancelled ? '#f9fafb' : '#ffffff',
                border: '1px solid #e5e7eb',
                borderRadius: '16px',
                padding: '1.25rem',
                marginBottom: '1.25rem',
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                opacity: isCancelled ? 0.85 : 1,
              }}
            >
              {/* Header Row */}
              <div
                style={{
                  display: 'flex',
                  justify: 'space-between',
                  alignItems: 'center',
                  borderBottom: '1px solid #e5e7eb',
                  paddingBottom: '0.875rem',
                  marginBottom: '1rem',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 700, color: isCancelled ? '#6b7280' : '#111827' }}>
                    📍 {booking.handoverStop?.placeName} ({booking.handoverStop?.time}) <span style={{ color: '#9ca3af', margin: '0 6px' }}>→</span> 🏁 {booking.collectionStop?.placeName} ({booking.collectionStop?.time})
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#6b7280', marginTop: '4px', fontWeight: 500 }}>
                    📅 <strong>Journey Date:</strong> <span style={{ color: '#ea580c', fontWeight: 700 }}>{formattedJourneyDate}</span> | Booking ID: <span style={{ fontFamily: 'monospace' }}>{booking._id}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  {/* Payment Badge */}
                  <span
                    style={{
                      background: isPaid ? '#dcfce7' : '#fef3c7',
                      color: isPaid ? '#166534' : '#92400e',
                      fontSize: '0.8125rem',
                      fontWeight: 700,
                      padding: '4px 12px',
                      borderRadius: '20px',
                    }}
                  >
                    {isPaid ? (isCash ? 'PAID (CASH)' : 'PAID') : isCash ? 'CASH AT HANDOVER' : 'PAYMENT PENDING'}
                  </span>

                  {/* Status Badge */}
                  <span
                    style={{
                      background: isCancelled ? '#fee2e2' : booking.status === 'delivered' ? '#dcfce7' : '#f1f5f9',
                      color: isCancelled ? '#991b1b' : booking.status === 'delivered' ? '#166534' : '#334155',
                      fontSize: '0.8125rem',
                      fontWeight: 700,
                      padding: '4px 12px',
                      borderRadius: '20px',
                      textTransform: 'capitalize',
                    }}
                  >
                    {booking.status?.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>

              {/* Grid Info */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '0.875rem',
                }}
              >
                <div style={{ background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '2px' }}>
                    Customer Details
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#0f172a' }}>
                    👤 {booking.customer?.name || 'Customer'}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '2px' }}>
                    {booking.customer?.mobile ? (
                      <a href={`tel:${booking.customer.mobile}`} style={{ color: '#0284c7', textDecoration: 'none', fontWeight: 600 }}>
                        📞 {booking.customer.mobile}
                      </a>
                    ) : '📞 N/A'}{' '}
                    | ✉️ {booking.customer?.email || 'N/A'}
                  </div>
                </div>

                <div style={{ background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '2px' }}>
                    Receiver Details
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#0f172a' }}>
                    📦 {booking.receiverName}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '2px' }}>
                    <a href={`tel:${booking.receiverMobile}`} style={{ color: '#0284c7', textDecoration: 'none', fontWeight: 600 }}>
                      📞 {booking.receiverMobile}
                    </a>
                  </div>
                </div>

                <div style={{ background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '2px' }}>
                    Parcel Specification
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#0f172a' }}>
                    Weight: {booking.parcelWeight} kg | Size: {booking.parcelSize}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '2px' }}>
                    Type: {booking.parcelType}
                  </div>
                </div>

                <div style={{ background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '2px' }}>
                    Delivery Fare
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '1.25rem', color: '#ea580c' }}>
                    ₹{booking.fare}
                  </div>
                  {booking.distanceKm && (
                    <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '2px' }}>
                      Distance: {booking.distanceKm} km
                    </div>
                  )}
                </div>
              </div>

              {/* Cancellation Reason / Refund Banner */}
              {isCancelled && (
                <div style={{ marginTop: '0.875rem', background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '8px', padding: '0.75rem 1rem' }}>
                  <div style={{ fontWeight: 700, color: '#991b1b', fontSize: '0.875rem' }}>
                    🚫 Booking Cancelled {booking.cancellationReason ? `(${booking.cancellationReason.replace(/_/g, ' ')})` : ''}
                  </div>
                  {booking.refundNote && (
                    <div style={{ color: '#b91c1c', fontSize: '0.8125rem', marginTop: '2px', fontWeight: 600 }}>
                      ℹ️ {booking.refundNote}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
