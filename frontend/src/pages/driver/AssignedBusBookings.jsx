import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import DriverHeader from './DriverHeader';

export default function AssignedBusBookings() {
  const { busId } = useParams();
  const navigate = useNavigate();

  const [bus, setBus] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [otpInputMap, setOtpInputMap] = useState({});
  const [photoMap, setPhotoMap] = useState({});
  const [verifyingMap, setVerifyingMap] = useState({});
  const [feedbackMap, setFeedbackMap] = useState({});
  const [pendingCaptureMap, setPendingCaptureMap] = useState({});
  const [captureMethodMap, setCaptureMethodMap] = useState({});

  const handlePhotoChange = (bookingId, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoMap((prev) => ({ ...prev, [bookingId]: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  // Live stop updates state
  const [liveUpdateMap, setLiveUpdateMap] = useState({});
  const [savingLiveMap, setSavingLiveMap] = useState({});

  useEffect(() => {
    const fetchBusBookings = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/booking/bus/${busId}`);
        setBus(res.data.bus || null);
        setBookings(res.data.bookings || []);

        // Pre-fill live update input map from bus.stops
        if (res.data.bus?.stops) {
          const initialMap = {};
          res.data.bus.stops.forEach((s) => {
            if (s.liveUpdate) {
              initialMap[s._id] = {
                actualTime: s.liveUpdate.actualTime || '',
                note: s.liveUpdate.note || '',
              };
            }
          });
          setLiveUpdateMap(initialMap);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load bookings for this bus');
      } finally {
        setLoading(false);
      }
    };

    fetchBusBookings();
  }, [busId]);

  const handleLiveUpdateChange = (stopId, field, value) => {
    setLiveUpdateMap((prev) => ({
      ...prev,
      [stopId]: { ...prev[stopId], [field]: value },
    }));
  };

  const handleSaveLiveUpdate = async (stopId) => {
    const updateData = liveUpdateMap[stopId] || {};
    setSavingLiveMap((prev) => ({ ...prev, [stopId]: true }));

    try {
      const res = await api.patch(`/bus/${busId}/stop/${stopId}/live-update`, {
        actualTime: updateData.actualTime || '',
        note: updateData.note || '',
      });

      setBus(res.data.bus);
      alert('Live stop arrival update saved successfully!');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save live update');
    } finally {
      setSavingLiveMap((prev) => ({ ...prev, [stopId]: false }));
    }
  };

  const submitStatusUpdate = async (bookingId, status, extraPayload = {}) => {
    setFeedbackMap((prev) => ({ ...prev, [bookingId]: null }));
    try {
      const res = await api.patch(`/booking/${bookingId}/status`, { status, ...extraPayload });
      const updated = res.data.booking;
      // Partial update for immediate UI feedback (includes paymentStatus/paymentMethod if captured)
      setBookings((prev) =>
        prev.map((b) => (b._id === bookingId ? { ...b, ...updated } : b))
      );
      setPendingCaptureMap((prev) => {
        const next = { ...prev };
        delete next[bookingId];
        return next;
      });
      setFeedbackMap((prev) => ({
        ...prev,
        [bookingId]: { type: 'success', message: `Status updated to ${status.replace(/_/g, ' ')}` },
      }));
      // Re-fetch full bookings list after reaching destination so OTP verify uses fresh server data
      if (status === 'reached_destination') {
        try {
          const fresh = await api.get(`/booking/bus/${busId}`);
          setBookings(fresh.data.bookings || []);
        } catch {
          // silently ignore — partial update above is still in place
        }
      }
    } catch (err) {
      setFeedbackMap((prev) => ({
        ...prev,
        [bookingId]: { type: 'error', message: err.response?.data?.message || 'Failed to update status' },
      }));
    }
  };

  const handleStatusUpdate = async (booking, status) => {
    const handoverStop = bus?.stops?.find((s) => s.placeName === booking.handoverStop?.placeName);
    const isHandoverBranch = handoverStop?.stopType === 'branch';
    const forwardStatuses = ['collected', 'dropped_at_origin', 'in_transit', 'reached_destination'];

    if (!isHandoverBranch && forwardStatuses.includes(status) && booking.paymentStatus !== 'paid') {
      setFeedbackMap((prev) => ({ ...prev, [booking._id]: null }));
      setPendingCaptureMap((prev) => ({ ...prev, [booking._id]: status }));
      return;
    }

    await submitStatusUpdate(booking._id, status);
  };

  const handleConfirmRoadsideCapture = async (bookingId) => {
    const targetStatus = pendingCaptureMap[bookingId];
    const paymentMethod = captureMethodMap[bookingId];
    if (!targetStatus) return;

    if (!['cash', 'upi'].includes(paymentMethod)) {
      setFeedbackMap((prev) => ({
        ...prev,
        [bookingId]: { type: 'error', message: 'Please select Cash or UPI collected at the roadside.' },
      }));
      return;
    }

    await submitStatusUpdate(bookingId, targetStatus, {
      paymentCollected: true,
      paymentMethod,
    });
  };

  const handleConfirmCash = async (bookingId) => {
    if (!window.confirm('Confirm that cash payment has been received for this parcel handover?')) return;
    setFeedbackMap((prev) => ({ ...prev, [bookingId]: null }));
    try {
      const res = await api.patch(`/booking/${bookingId}/confirm-cash`);
      setBookings((prev) =>
        prev.map((b) =>
          b._id === bookingId ? { ...b, paymentStatus: res.data.booking.paymentStatus } : b
        )
      );
      setFeedbackMap((prev) => ({
        ...prev,
        [bookingId]: { type: 'success', message: 'Cash payment confirmed as received!' },
      }));
    } catch (err) {
      setFeedbackMap((prev) => ({
        ...prev,
        [bookingId]: { type: 'error', message: err.response?.data?.message || 'Failed to confirm cash payment' },
      }));
    }
  };

  const handleVerifyOtp = async (bookingId) => {
    const otp = otpInputMap[bookingId] || '';
    if (!otp) {
      alert('Please enter the 4-digit OTP');
      return;
    }

    const deliveryPhoto = photoMap[bookingId] || null;

    setVerifyingMap((prev) => ({ ...prev, [bookingId]: true }));
    setFeedbackMap((prev) => ({ ...prev, [bookingId]: null }));

    try {
      const res = await api.patch(`/booking/${bookingId}/verify-delivery`, { otp, deliveryPhoto });
      setBookings((prev) =>
        prev.map((b) => (b._id === bookingId ? { ...b, status: res.data.booking.status, deliveryPhoto: res.data.booking.deliveryPhoto } : b))
      );
      setFeedbackMap((prev) => ({
        ...prev,
        [bookingId]: { type: 'success', message: 'Delivery verified successfully!' },
      }));
    } catch (err) {
      setFeedbackMap((prev) => ({
        ...prev,
        [bookingId]: { type: 'error', message: err.response?.data?.message || 'Incorrect OTP' },
      }));
    } finally {
      setVerifyingMap((prev) => ({ ...prev, [bookingId]: false }));
    }
  };

  const formattedDate = bus?.journeyDate
    ? new Date(bus.journeyDate).toLocaleDateString(undefined, {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '';

  const renderTimerBadge = (booking) => {
    if (booking.status !== 'waiting_for_pickup' || !booking.waitingSince) return null;

    const diffMs = Date.now() - new Date(booking.waitingSince).getTime();
    const elapsedMins = Math.floor(diffMs / 60000);

    let bg = '#dcfce7';
    let color = '#15803d';
    let border = '#86efac';
    let icon = '🟢';
    let label = `Waiting: ${elapsedMins}m`;

    if (elapsedMins >= 14) {
      bg = '#fee2e2';
      color = '#991b1b';
      border = '#fca5a5';
      icon = '🚨';
      label = `Waiting: ${elapsedMins}m (Timeout Imminent!)`;
    } else if (elapsedMins >= 10) {
      bg = '#fef3c7';
      color = '#92400e';
      border = '#fde68a';
      icon = '⚠️';
      label = `Waiting: ${elapsedMins}m (Approaching 15m limit)`;
    }

    return (
      <span
        style={{
          background: bg,
          color: color,
          border: `1px solid ${border}`,
          padding: '4px 10px',
          borderRadius: '16px',
          fontSize: '0.78rem',
          fontWeight: 800,
        }}
      >
        {icon} {label}
      </span>
    );
  };

  return (
    <div>
      <DriverHeader />

      <div style={{ maxWidth: '850px', margin: '30px auto', padding: '0 1rem' }}>
        <button
          onClick={() => navigate('/driver/assigned-bus')}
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
          ← Back to Assigned Buses
        </button>

        {loading && <p style={{ textAlign: 'center', marginTop: '30px' }}>Loading bus shipments...</p>}
        {error && <p style={{ textAlign: 'center', color: '#dc2626', marginTop: '30px' }}>{error}</p>}

        {bus && (
          <>
            {/* Bus Header */}
            <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '14px', padding: '1.25rem', marginBottom: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, color: '#111827' }}>
                🚌 Bus: {bus.busNumber}
              </h1>
              <p style={{ color: '#6b7280', margin: '4px 0 0', fontSize: '0.9rem' }}>
                📅 <strong>Journey Date:</strong> {formattedDate} | Status: <strong style={{ textTransform: 'capitalize' }}>{bus.status?.replace(/_/g, ' ')}</strong>
              </p>
            </div>

            {/* Live Stop Arrival Updates Section */}
            <div style={{ background: '#fff8f0', border: '1px solid #fed7aa', borderRadius: '14px', padding: '1.25rem', marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#9a3412', margin: '0 0 0.5rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                ⚡ Update Live Arrival Times per Stop
              </h2>
              <p style={{ fontSize: '0.85rem', color: '#c2410c', marginBottom: '1rem' }}>
                Post real-time arrival updates if running early or late so customers waiting at pickup/delivery stops receive live timing notifications.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                {bus.stops?.map((stop, idx) => {
                  const currentInput = liveUpdateMap[stop._id] || {};
                  const isSaving = savingLiveMap[stop._id];
                  const hasLiveUpdate = stop.liveUpdate?.actualTime;

                  return (
                    <div
                      key={stop._id}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #ea580c',
                        borderRadius: '10px',
                        padding: '0.875rem 1rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.5rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#111827' }}>
                          Stop {idx + 1}: {stop.placeName} (Scheduled: <strong>{stop.time}</strong>)
                        </span>

                        {hasLiveUpdate && (
                          <span style={{ background: '#ffedd5', color: '#9a3412', padding: '3px 10px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 700 }}>
                            ⚡ Live: {stop.liveUpdate.actualTime} {stop.liveUpdate.note ? `(${stop.liveUpdate.note})` : ''}
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginTop: '4px' }}>
                        <div>
                          <label style={{ fontSize: '0.75rem', fontWeight: 700, display: 'block', color: '#6b7280' }}>Actual Time</label>
                          <input
                            type="time"
                            value={currentInput.actualTime || ''}
                            onChange={(e) => handleLiveUpdateChange(stop._id, 'actualTime', e.target.value)}
                            style={{ padding: '6px', borderRadius: '6px', border: '1px solid #ccc', fontSize: '0.85rem' }}
                          />
                        </div>

                        <div style={{ flex: 1, minWidth: '180px' }}>
                          <label style={{ fontSize: '0.75rem', fontWeight: 700, display: 'block', color: '#6b7280' }}>Status Note (Optional)</label>
                          <input
                            type="text"
                            placeholder="e.g. Running 15 min early"
                            value={currentInput.note || ''}
                            onChange={(e) => handleLiveUpdateChange(stop._id, 'note', e.target.value)}
                            style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #ccc', width: '100%', fontSize: '0.85rem' }}
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSaveLiveUpdate(stop._id)}
                          disabled={isSaving}
                          style={{
                            marginTop: '16px',
                            padding: '7px 14px',
                            background: '#ea580c',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '6px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            fontSize: '0.8125rem',
                          }}
                        >
                          {isSaving ? 'Saving...' : 'Save Live Update'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {!loading && !error && bookings.length === 0 && (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: '#fff', borderRadius: '14px', border: '1px solid #e5e7eb', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📦📋</div>
            <p style={{ fontSize: '1.05rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.5rem' }}>
              No parcel bookings registered on this bus
            </p>
            <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
              Parcels booked by customers for this bus route will appear here.
            </p>
          </div>
        )}

        {bookings.map((booking) => {
          const feedback = feedbackMap[booking._id];
          const isDelivered = booking.status === 'delivered';
          const isCancelled = booking.status === 'cancelled';

          const handoverStop = bus?.stops?.find((s) => s.placeName === booking.handoverStop?.placeName);
          const collectionStop = bus?.stops?.find((s) => s.placeName === booking.collectionStop?.placeName);

          const isHandoverBranch = handoverStop?.stopType === 'branch';
          const isCollectionBranch = collectionStop?.stopType === 'branch';

          const statusButtons = [];
          if (!isHandoverBranch) {
            statusButtons.push({ key: 'waiting_for_pickup', label: '⏳ Waiting Pickup', col: { active: '#64748b', light: '#f1f5f9', border: '#94a3b8' } });
            statusButtons.push({ key: 'collected', label: '📦 Mark Collected', col: { active: '#0284c7', light: '#e0f2fe', border: '#38bdf8' } });
          } else {
            statusButtons.push({ key: 'waiting_for_pickup', label: '⏳ Waiting at Hub', col: { active: '#64748b', light: '#f1f5f9', border: '#94a3b8' } });
          }

          statusButtons.push({ key: 'in_transit', label: '🚌 Mark In Transit', col: { active: '#d97706', light: '#fef3c7', border: '#fde68a' } });

          if (!isCollectionBranch) {
            statusButtons.push({ key: 'reached_destination', label: '📍 Mark Arrived', col: { active: '#059669', light: '#dcfce7', border: '#6ee7b7' } });
          }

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
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span style={{ fontSize: '1rem', fontWeight: 700, color: isCancelled ? '#6b7280' : '#111827' }}>
                  📍 {booking.handoverStop?.placeName} → 🏁 {booking.collectionStop?.placeName}
                </span>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  {renderTimerBadge(booking)}
                  <span
                    style={{
                      background: isDelivered ? '#dcfce7' : isCancelled ? '#fee2e2' : '#fef3c7',
                      color: isDelivered ? '#166534' : isCancelled ? '#991b1b' : '#92400e',
                      fontSize: '0.8125rem',
                      fontWeight: 700,
                      padding: '4px 12px',
                      borderRadius: '20px',
                      textTransform: 'uppercase',
                    }}
                  >
                    {booking.status?.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', fontSize: '0.875rem', marginBottom: '1rem', background: '#f8fafc', padding: '0.875rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <div>
                  <strong>Sender:</strong> {booking.customer?.name}{' '}
                  {booking.customer?.mobile && (
                    <a href={`tel:${booking.customer.mobile}`} style={{ color: '#0284c7', textDecoration: 'none', fontWeight: 600 }}>
                      (📞 {booking.customer.mobile})
                    </a>
                  )}
                </div>
                <div>
                  <strong>Receiver:</strong> {booking.receiverName}{' '}
                  {booking.receiverMobile && (
                    <a href={`tel:${booking.receiverMobile}`} style={{ color: '#0284c7', textDecoration: 'none', fontWeight: 600 }}>
                      (📞 {booking.receiverMobile})
                    </a>
                  )}
                </div>
                <div>
                  <strong>Parcel:</strong> {booking.parcelWeight}kg ({booking.parcelSize}) — {booking.parcelType}
                </div>
                <div>
                  <strong>Fare:</strong> ₹{booking.fare} (
                  <span style={{ fontWeight: 700, color: booking.paymentStatus === 'paid' ? '#059669' : '#d97706' }}>
                    {booking.paymentStatus === 'paid'
                      ? (booking.paymentMethod === 'cash'
                        ? 'Paid (Cash)'
                        : booking.paymentMethod === 'upi'
                        ? 'Paid (UPI)'
                        : 'Paid')
                      : (booking.paymentMethod === 'cash' ? 'Pending Cash Payment' : 'Unpaid (Collect at Pickup)')}
                  </span>
                  )
                </div>
              </div>

              {/* Driver Actions */}
              {!isDelivered && !isCancelled && (
                <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: '1rem' }}>
                  {/* Cash Collection Confirmation */}
                  {booking.paymentMethod === 'cash' && booking.paymentStatus === 'pending' && (
                    <div style={{ marginBottom: '1rem', background: '#ecfdf5', padding: '0.875rem 1.25rem', borderRadius: '12px', border: '1.5px solid #6ee7b7', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', boxShadow: '0 2px 8px rgba(16,185,129,0.1)' }}>
                      <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#065f46' }}>
                        💵 Cash Collection Required: Collect ₹{booking.fare} at handover
                      </span>
                      <button
                        onClick={() => handleConfirmCash(booking._id)}
                        style={{
                          padding: '8px 18px',
                          background: 'linear-gradient(135deg, #059669, #047857)',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '8px',
                          fontWeight: 800,
                          fontSize: '0.875rem',
                          cursor: 'pointer',
                          boxShadow: '0 2px 6px rgba(5,150,105,0.3)',
                        }}
                      >
                        ✅ Confirm Cash Received
                      </button>
                    </div>
                  )}

                  <p style={{ fontSize: '0.75rem', fontWeight: 800, marginBottom: '0.625rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    Update Shipment Progress:
                  </p>

                  {/* Issue 1 Fix: 2×2 grid on mobile, 4-col on desktop — all 4 steps always visible */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '0.5rem',
                    marginBottom: '1rem',
                  }}>
                    {statusButtons.map((btn) => {
                      const isActive = booking.status === btn.key;
                      const col = btn.col;
                      return (
                        <button
                          key={btn.key}
                          type="button"
                          onClick={() => handleStatusUpdate(booking, btn.key)}
                          style={{
                            padding: '10px 8px',
                            borderRadius: '10px',
                            border: isActive ? `2px solid ${col.active}` : `1.5px solid ${col.border}`,
                            background: isActive ? col.active : col.light,
                            color: isActive ? '#ffffff' : col.active,
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                            textAlign: 'center',
                            boxShadow: isActive ? `0 2px 8px ${col.active}40` : 'none',
                            transition: 'all 0.15s ease',
                            lineHeight: 1.3,
                          }}
                        >
                          {btn.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Branch Pickup Unpaid Reminder */}
                  {isHandoverBranch && booking.paymentStatus !== 'paid' && (
                    <div style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', padding: '0.65rem 0.9rem', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 600, marginBottom: '1rem' }}>
                      🏢 Origin branch must collect payment (₹{booking.fare}) and mark this parcel received before transit.
                    </div>
                  )}

                  {/* Mid-Road Payment Capture Prompt */}
                  {pendingCaptureMap[booking._id] && (
                    <div style={{ background: '#ecfdf5', border: '1.5px solid #6ee7b7', borderRadius: '12px', padding: '1rem', marginBottom: '1rem' }}>
                      <p style={{ margin: '0 0 8px', fontSize: '0.875rem', fontWeight: 800, color: '#065f46' }}>
                        💵 Confirm Roadside Payment Collected (₹{booking.fare}) before marking &ldquo;{pendingCaptureMap[booking._id].replace(/_/g, ' ')}&rdquo;:
                      </p>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                        {['cash', 'upi'].map((method) => {
                          const selected = captureMethodMap[booking._id] === method;
                          return (
                            <button
                              key={method}
                              type="button"
                              onClick={() => setCaptureMethodMap((prev) => ({ ...prev, [booking._id]: method }))}
                              style={{
                                padding: '7px 14px',
                                borderRadius: '8px',
                                border: selected ? '2px solid #059669' : '1px solid #94a3b8',
                                background: selected ? '#059669' : '#ffffff',
                                color: selected ? '#ffffff' : '#334155',
                                fontWeight: 700,
                                fontSize: '0.82rem',
                                cursor: 'pointer',
                              }}
                            >
                              {method === 'cash' ? '💵 Cash Collected' : '📱 UPI Collected'}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => handleConfirmRoadsideCapture(booking._id)}
                          style={{
                            padding: '8px 16px',
                            borderRadius: '8px',
                            border: 'none',
                            background: 'linear-gradient(135deg, #059669, #047857)',
                            color: '#ffffff',
                            fontWeight: 800,
                            fontSize: '0.82rem',
                            cursor: 'pointer',
                          }}
                        >
                          ✅ Confirm &amp; Update Status
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingCaptureMap((prev) => {
                            const next = { ...prev };
                            delete next[booking._id];
                            return next;
                          })}
                          style={{
                            padding: '8px 12px',
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            background: '#ffffff',
                            color: '#475569',
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Branch Hub Delivery Notice for Driver */}
                  {isCollectionBranch ? (
                    <div style={{ background: '#f0fdf4', border: '1.5px solid #86efac', borderRadius: '12px', padding: '1rem', marginTop: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ fontSize: '1.2rem' }}>🏢</span>
                        <span style={{ fontWeight: 800, color: '#166534', fontSize: '0.9rem' }}>
                          Destination Hub: {collectionStop?.placeName} (Branch Staff Delivery)
                        </span>
                      </div>
                      <p style={{ margin: 0, fontSize: '0.8125rem', color: '#15803d' }}>
                        This parcel will be handed off to the destination branch staff upon arrival. Hub staff unloads it and verifies OTP with the receiver.
                      </p>
                      {collectionStop?.branchSnapshot?.shopAddress && (
                        <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px dashed #bbf7d0', fontSize: '0.78rem', color: '#166534' }}>
                          <div>📍 <strong>Hub Address:</strong> {collectionStop.branchSnapshot.shopAddress}</div>
                          {collectionStop.branchSnapshot.contactPersonName && (
                            <div>👤 <strong>Staff Contact:</strong> {collectionStop.branchSnapshot.contactPersonName} {collectionStop.branchSnapshot.mobile ? `(${collectionStop.branchSnapshot.mobile})` : ''}</div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Big Keypad Style OTP Verification for Mid-Road / Legacy stops */
                    booking.status === 'reached_destination' && (
                      <div style={{ background: '#ecfdf5', border: '1.5px solid #6ee7b7', borderRadius: '12px', padding: '1.25rem' }}>
                        <p style={{ fontWeight: 800, color: '#065f46', fontSize: '0.95rem', margin: '0 0 8px' }}>
                          🔑 Verify Receiver 4-Digit OTP to Complete Delivery:
                        </p>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            maxLength={4}
                            placeholder="••••"
                            value={otpInputMap[booking._id] || ''}
                            onChange={(e) => setOtpInputMap({ ...otpInputMap, [booking._id]: e.target.value })}
                            style={{
                              padding: '10px 14px',
                              width: '160px',
                              borderRadius: '10px',
                              border: '2px solid #059669',
                              fontWeight: 900,
                              fontSize: '1.4rem',
                              letterSpacing: '0.3em',
                              textAlign: 'center',
                              background: '#ffffff',
                              color: '#065f46',
                              boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.04)',
                            }}
                          />
                          <button
                            onClick={() => handleVerifyOtp(booking._id)}
                            disabled={verifyingMap[booking._id]}
                            style={{
                              padding: '12px 22px',
                              background: 'linear-gradient(135deg, #059669, #047857)',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '10px',
                              fontWeight: 800,
                              fontSize: '0.9rem',
                              cursor: 'pointer',
                              boxShadow: '0 4px 10px rgba(5,150,105,0.25)',
                            }}
                          >
                            {verifyingMap[booking._id] ? 'Verifying...' : 'Verify & Deliver ✅'}
                          </button>
                        </div>

                        <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px dashed #a7f3d0', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                          <label style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#047857' }}>
                            📷 Delivery Proof Photo (Optional):
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            onChange={(e) => handlePhotoChange(booking._id, e.target.files[0])}
                            style={{ fontSize: '0.8125rem', color: '#065f46' }}
                          />
                          {photoMap[booking._id] && (
                            <span style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 800, background: '#dcfce7', padding: '2px 8px', borderRadius: '10px' }}>
                              ✓ Photo Attached
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}

              {feedback && (
                <p style={{ fontSize: '0.85rem', fontWeight: 700, marginTop: '10px', color: feedback.type === 'success' ? '#059669' : '#dc2626' }}>
                  {feedback.message}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
