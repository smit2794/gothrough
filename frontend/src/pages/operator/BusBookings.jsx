import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../api/axios';
import OperatorHeader from './OperatorHeader';
import './BusBookings.css';

export default function BusBookings() {
  const { busId } = useParams();

  const [bus, setBus] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchBusBookings = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/booking/bus/${busId}`);
        setBus(res.data.bus);
        setBookings(res.data.bookings || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load bookings for this bus');
      } finally {
        setLoading(false);
      }
    };

    fetchBusBookings();
  }, [busId]);

  return (
    <div>
      <OperatorHeader />

      <div className="bus-bookings-container">
        <div style={{ marginBottom: '1rem' }}>
          <Link to="/operator/bus-history" style={{ color: '#e67e22', textDecoration: 'none', fontWeight: 600 }}>
            ← Back
          </Link>
        </div>

        <div className="bus-bookings-header">
          <h1 className="bus-bookings-title">
            Bookings for Bus {bus ? bus.busNumber : ''}
          </h1>
          <p className="bus-bookings-subtitle">
            All customer parcel shipments registered for this bus route
          </p>
        </div>

        {loading && <p style={{ textAlign: 'center', marginTop: '30px' }}>Loading bus bookings...</p>}
        {error && <p style={{ textAlign: 'center', color: 'red', marginTop: '30px' }}>{error}</p>}

        {!loading && !error && bookings.length === 0 && (
          <p style={{ textAlign: 'center', color: '#6b7280', marginTop: '30px' }}>
            No parcel bookings found for this bus yet.
          </p>
        )}

        {bookings.map((booking) => (
          <div key={booking._id} className="operator-booking-card">
            <div className="operator-booking-header">
              <span style={{ fontWeight: 700, fontSize: '1rem', color: '#111827' }}>
                Booking ID: {booking._id}
              </span>
              <div className="booking-badge-group">
                <span className={booking.paymentStatus === 'paid' ? 'badge-paid' : 'badge-pending'}>
                  Payment: {booking.paymentStatus?.toUpperCase() || 'PENDING'}
                </span>
                <span
                  className="badge-status"
                  style={
                    booking.status === 'cancelled'
                      ? { background: '#fee2e2', color: '#991b1b' }
                      : booking.status === 'delivered'
                      ? { background: '#dcfce7', color: '#166534' }
                      : {}
                  }
                >
                  Status: {booking.status?.replace(/_/g, ' ')}
                </span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div style={{ background: '#f5f7fa', padding: '0.875rem 1rem', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#6b7280', marginBottom: '4px' }}>
                  Handover Stop (Pickup)
                </div>
                <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#111827' }}>
                  📍 {booking.handoverStop?.placeName} ({booking.handoverStop?.time})
                </div>
              </div>

              <div style={{ background: '#f5f7fa', padding: '0.875rem 1rem', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#6b7280', marginBottom: '4px' }}>
                  Collection Stop (Destination)
                </div>
                <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#111827' }}>
                  🏁 {booking.collectionStop?.placeName} ({booking.collectionStop?.time})
                </div>
              </div>

              <div style={{ background: '#f5f7fa', padding: '0.875rem 1rem', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#6b7280', marginBottom: '4px' }}>
                  Customer Details
                </div>
                <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#111827' }}>
                  👤 {booking.customer?.name || 'Customer'}
                </div>
                <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginTop: '2px' }}>
                  📞 {booking.customer?.mobile || 'N/A'} | ✉️ {booking.customer?.email || 'N/A'}
                </div>
              </div>

              <div style={{ background: '#f5f7fa', padding: '0.875rem 1rem', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#6b7280', marginBottom: '4px' }}>
                  Receiver Details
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
                  Category: {booking.parcelType}
                </div>
              </div>

              <div style={{ background: '#f5f7fa', padding: '0.875rem 1rem', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#6b7280', marginBottom: '4px' }}>
                  Fare Amount
                </div>
                <div style={{ fontWeight: 800, fontSize: '1.25rem', color: '#d35400' }}>
                  ₹{booking.fare}
                </div>
                <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginTop: '2px' }}>
                  Distance: {booking.distanceKm} km
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
