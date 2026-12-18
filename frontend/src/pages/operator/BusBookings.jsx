import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import OperatorHeader from './OperatorHeader';
import './BusBookings.css';

export default function BusBookings() {
  const { busId } = useParams();
  const { user } = useAuth();
  const currentUserId = user?.userId || user?._id;

  const [bus, setBus] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [callerIsParent, setCallerIsParent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Hub actions state
  const [actionLoadingMap, setActionLoadingMap] = useState({});
  const [feedbackMap, setFeedbackMap] = useState({});
  const [otpInputMap, setOtpInputMap] = useState({});
  const [receivedMethodMap, setReceivedMethodMap] = useState({});

  useEffect(() => {
    const fetchBusBookings = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/booking/bus/${busId}`);
        setBus(res.data.bus);
        setBookings(res.data.bookings || []);
        setCallerIsParent(Boolean(res.data.callerIsParent));
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load bookings for this bus');
      } finally {
        setLoading(false);
      }
    };

    fetchBusBookings();
  }, [busId]);

  const handleMarkReceived = async (booking) => {
    const bookingId = booking._id;
    const isAlreadyPaid = booking.paymentStatus === 'paid';
    const chosenMethod = receivedMethodMap[bookingId];

    if (!isAlreadyPaid && !['cash', 'upi'].includes(chosenMethod)) {
      setFeedbackMap((prev) => ({
        ...prev,
        [bookingId]: { type: 'error', message: 'Please choose how the customer paid (Cash or UPI) first.' },
      }));
      return;
    }

    setActionLoadingMap((prev) => ({ ...prev, [bookingId]: true }));
    setFeedbackMap((prev) => ({ ...prev, [bookingId]: null }));
    try {
      const payload = isAlreadyPaid ? {} : { paymentMethod: chosenMethod };
      const res = await api.patch(`/booking/${bookingId}/mark-received`, payload);
      const updated = res.data.booking;
      setBookings((prev) =>
        prev.map((b) => (b._id === bookingId ? { ...b, ...updated } : b))
      );
      const commText = updated?.commissionAmount != null
        ? ` Commission ₹${updated.commissionAmount} (${updated.commissionRate}%) deducted from company wallet.`
        : '';
      setFeedbackMap((prev) => ({
        ...prev,
        [bookingId]: { type: 'success', message: `Parcel marked as received at origin hub!${commText}` },
      }));
      window.dispatchEvent(new Event('wallet-updated'));
    } catch (err) {
      setFeedbackMap((prev) => ({
        ...prev,
        [bookingId]: { type: 'error', message: err.response?.data?.message || 'Failed to mark received' },
      }));
    } finally {
      setActionLoadingMap((prev) => ({ ...prev, [bookingId]: false }));
    }
  };

  const handleMarkLoaded = async (bookingId) => {
    setActionLoadingMap((prev) => ({ ...prev, [bookingId]: true }));
    setFeedbackMap((prev) => ({ ...prev, [bookingId]: null }));
    try {
      const res = await api.patch(`/booking/${bookingId}/mark-loaded`);
      setBookings((prev) =>
        prev.map((b) => (b._id === bookingId ? { ...b, status: res.data.booking.status } : b))
      );
      setFeedbackMap((prev) => ({
        ...prev,
        [bookingId]: { type: 'success', message: 'Parcel marked as loaded onto bus!' },
      }));
    } catch (err) {
      setFeedbackMap((prev) => ({
        ...prev,
        [bookingId]: { type: 'error', message: err.response?.data?.message || 'Failed to mark loaded' },
      }));
    } finally {
      setActionLoadingMap((prev) => ({ ...prev, [bookingId]: false }));
    }
  };

  const handleMarkUnloaded = async (bookingId) => {
    setActionLoadingMap((prev) => ({ ...prev, [bookingId]: true }));
    setFeedbackMap((prev) => ({ ...prev, [bookingId]: null }));
    try {
      const res = await api.patch(`/booking/${bookingId}/mark-unloaded`);
      setBookings((prev) =>
        prev.map((b) => (b._id === bookingId ? { ...b, status: res.data.booking.status } : b))
      );
      setFeedbackMap((prev) => ({
        ...prev,
        [bookingId]: { type: 'success', message: 'Parcel marked as unloaded at destination hub!' },
      }));
    } catch (err) {
      setFeedbackMap((prev) => ({
        ...prev,
        [bookingId]: { type: 'error', message: err.response?.data?.message || 'Failed to mark unloaded' },
      }));
    } finally {
      setActionLoadingMap((prev) => ({ ...prev, [bookingId]: false }));
    }
  };

  const handleVerifyDelivery = async (bookingId) => {
    const otp = otpInputMap[bookingId];
    if (!otp || !otp.trim()) {
      alert('Please enter the 4-digit OTP provided by the receiver.');
      return;
    }

    setActionLoadingMap((prev) => ({ ...prev, [bookingId]: true }));
    setFeedbackMap((prev) => ({ ...prev, [bookingId]: null }));
    try {
      const res = await api.patch(`/booking/${bookingId}/verify-delivery`, { otp: otp.trim() });
      setBookings((prev) =>
        prev.map((b) => (b._id === bookingId ? { ...b, status: res.data.booking.status } : b))
      );
      setFeedbackMap((prev) => ({
        ...prev,
        [bookingId]: { type: 'success', message: 'Delivery verified successfully! Parcel delivered.' },
      }));
    } catch (err) {
      setFeedbackMap((prev) => ({
        ...prev,
        [bookingId]: { type: 'error', message: err.response?.data?.message || 'Verification failed. Incorrect OTP.' },
      }));
    } finally {
      setActionLoadingMap((prev) => ({ ...prev, [bookingId]: false }));
    }
  };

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

        {bookings.map((booking) => {
          const handoverStop = bus?.stops?.find((s) => s.placeName === booking.handoverStop?.placeName);
          const collectionStop = bus?.stops?.find((s) => s.placeName === booking.collectionStop?.placeName);

          const isOriginBranch = handoverStop?.stopType === 'branch' && (
            handoverStop?.linkedBranch?.toString() === currentUserId ||
            handoverStop?.branchSnapshot?.branchId?.toString() === currentUserId ||
            callerIsParent
          );

          const isDestBranch = collectionStop?.stopType === 'branch' && (
            collectionStop?.linkedBranch?.toString() === currentUserId ||
            collectionStop?.branchSnapshot?.branchId?.toString() === currentUserId ||
            callerIsParent
          );

          const feedback = feedbackMap[booking._id];

          return (
            <div key={booking._id} className="operator-booking-card">
              <div className="operator-booking-header">
                <span style={{ fontWeight: 700, fontSize: '1rem', color: '#111827' }}>
                  Booking ID: {booking._id}
                </span>
                <div className="booking-badge-group">
                  <span className={booking.paymentStatus === 'paid' ? 'badge-paid' : 'badge-pending'}>
                    Payment:{' '}
                    {booking.paymentStatus === 'paid'
                      ? `PAID (${(booking.paymentMethod || 'online').toUpperCase()})`
                      : 'PENDING'}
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
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#6b7280' }}>
                      Handover Stop (Pickup)
                    </span>
                    {handoverStop?.stopType === 'branch' && (
                      <span style={{ background: '#dcfce7', color: '#166534', fontSize: '0.7rem', fontWeight: 700, padding: '1px 6px', borderRadius: '8px' }}>
                        🏢 Branch Hub
                      </span>
                    )}
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#111827' }}>
                    📍 {booking.handoverStop?.placeName} ({booking.handoverStop?.time})
                  </div>
                  {handoverStop?.branchSnapshot?.shopAddress && (
                    <div style={{ fontSize: '0.75rem', color: '#4b5563', marginTop: '2px' }}>
                      {handoverStop.branchSnapshot.shopAddress}
                    </div>
                  )}
                </div>

                <div style={{ background: '#f5f7fa', padding: '0.875rem 1rem', borderRadius: '10px', border: '1px solid #e5e7eb' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#6b7280' }}>
                      Collection Stop (Destination)
                    </span>
                    {collectionStop?.stopType === 'branch' && (
                      <span style={{ background: '#ede9fe', color: '#6d28d9', fontSize: '0.7rem', fontWeight: 700, padding: '1px 6px', borderRadius: '8px' }}>
                        🏢 Branch Hub
                      </span>
                    )}
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#111827' }}>
                    🏁 {booking.collectionStop?.placeName} ({booking.collectionStop?.time})
                  </div>
                  {collectionStop?.branchSnapshot?.shopAddress && (
                    <div style={{ fontSize: '0.75rem', color: '#4b5563', marginTop: '2px' }}>
                      {collectionStop.branchSnapshot.shopAddress}
                    </div>
                  )}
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

              {/* Operator Hub Actions Panel */}
              <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #e5e7eb' }}>
                {feedback && (
                  <div style={{
                    padding: '8px 12px',
                    borderRadius: '6px',
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    marginBottom: '10px',
                    background: feedback.type === 'success' ? '#f0fdf4' : '#fef2f2',
                    color: feedback.type === 'success' ? '#166534' : '#991b1b',
                    border: `1px solid ${feedback.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
                  }}>
                    {feedback.message}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                  {/* Origin Hub Actions */}
                  {isOriginBranch && ['booking_confirmed', 'waiting_for_pickup'].includes(booking.status) && (
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', background: '#f0f9ff', padding: '8px 12px', borderRadius: '8px', border: '1px solid #bae6fd' }}>
                      {booking.paymentStatus !== 'paid' ? (
                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0369a1' }}>Collected:</span>
                          {['cash', 'upi'].map((method) => {
                            const selected = receivedMethodMap[booking._id] === method;
                            return (
                              <button
                                key={method}
                                type="button"
                                onClick={() => setReceivedMethodMap((prev) => ({ ...prev, [booking._id]: method }))}
                                style={{
                                  padding: '5px 10px',
                                  borderRadius: '6px',
                                  border: selected ? '2px solid #0284c7' : '1px solid #94a3b8',
                                  background: selected ? '#0284c7' : '#ffffff',
                                  color: selected ? '#ffffff' : '#334155',
                                  fontWeight: 700,
                                  fontSize: '0.78rem',
                                  cursor: 'pointer',
                                }}
                              >
                                {method === 'cash' ? '💵 Cash' : '📱 UPI'}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#047857' }}>
                          ✓ Pre-paid ({(booking.paymentMethod || 'online').toUpperCase()})
                        </span>
                      )}

                      <button
                        onClick={() => handleMarkReceived(booking)}
                        disabled={actionLoadingMap[booking._id]}
                        style={{
                          padding: '8px 16px',
                          background: '#0891b2',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '8px',
                          fontWeight: 700,
                          fontSize: '0.8125rem',
                          cursor: 'pointer',
                        }}
                      >
                        {actionLoadingMap[booking._id] ? 'Updating...' : '📥 Mark Received at Hub'}
                      </button>
                    </div>
                  )}

                  {isOriginBranch && booking.status === 'dropped_at_origin' && (
                    <button
                      onClick={() => handleMarkLoaded(booking._id)}
                      disabled={actionLoadingMap[booking._id]}
                      style={{
                        padding: '8px 16px',
                        background: '#2563eb',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '8px',
                        fontWeight: 700,
                        fontSize: '0.8125rem',
                        cursor: 'pointer',
                      }}
                    >
                      {actionLoadingMap[booking._id] ? 'Updating...' : '🚌 Mark Loaded on Bus'}
                    </button>
                  )}

                  {/* Destination Hub Actions */}
                  {isDestBranch && ['in_transit', 'loaded_on_bus'].includes(booking.status) && (
                    <button
                      onClick={() => handleMarkUnloaded(booking._id)}
                      disabled={actionLoadingMap[booking._id]}
                      style={{
                        padding: '8px 16px',
                        background: '#7c3aed',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '8px',
                        fontWeight: 700,
                        fontSize: '0.8125rem',
                        cursor: 'pointer',
                      }}
                    >
                      {actionLoadingMap[booking._id] ? 'Updating...' : '📍 Mark Unloaded at Hub'}
                    </button>
                  )}

                  {/* Destination Hub OTP Verification */}
                  {(isDestBranch || (collectionStop?.stopType !== 'branch' && booking.status === 'reached_destination')) &&
                    ['unloaded_at_destination', 'reached_destination'].includes(booking.status) && (
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', background: '#ecfdf5', padding: '8px 12px', borderRadius: '8px', border: '1px solid #a7f3d0', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#065f46' }}>
                          🔑 Receiver OTP:
                        </span>
                        <input
                          type="text"
                          maxLength={4}
                          placeholder="4-digit OTP"
                          value={otpInputMap[booking._id] || ''}
                          onChange={(e) => setOtpInputMap({ ...otpInputMap, [booking._id]: e.target.value })}
                          style={{
                            width: '110px',
                            padding: '6px 8px',
                            borderRadius: '6px',
                            border: '1px solid #059669',
                            fontWeight: 700,
                            fontSize: '0.9rem',
                            textAlign: 'center',
                            letterSpacing: '0.15em',
                          }}
                        />
                        <button
                          onClick={() => handleVerifyDelivery(booking._id)}
                          disabled={actionLoadingMap[booking._id]}
                          style={{
                            padding: '6px 14px',
                            background: '#059669',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '6px',
                            fontWeight: 700,
                            fontSize: '0.8125rem',
                            cursor: 'pointer',
                          }}
                        >
                          {actionLoadingMap[booking._id] ? 'Verifying...' : 'Verify & Deliver ✅'}
                        </button>
                      </div>
                    )}

                  {!isOriginBranch && !isDestBranch && (
                    <span style={{ fontSize: '0.78rem', color: '#6b7280', fontStyle: 'italic' }}>
                      {booking.status === 'delivered' ? '✅ Parcel successfully delivered' : 'ℹ️ Hub actions managed by responsible branch account'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
