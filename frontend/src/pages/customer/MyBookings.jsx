import { useState, useEffect } from 'react';
import api from '../../api/axios';
import CustomerHeader from './CustomerHeader';

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedOtpMap, setCopiedOtpMap] = useState({});
  const [copiedLinkMap, setCopiedLinkMap] = useState({});

  // Receipt Modal State (Phase 7)
  const [selectedReceiptBooking, setSelectedReceiptBooking] = useState(null);

  // Mobile Collapse State (Phase 3)
  const [expandedMap, setExpandedMap] = useState({});

  const toggleExpand = (bookingId) => {
    setExpandedMap((prev) => ({ ...prev, [bookingId]: !prev[bookingId] }));
  };

  // Rating & Review State (Phase 8)
  const [ratingMap, setRatingMap] = useState({});
  const [reviewMap, setReviewMap] = useState({});
  const [submittingRatingMap, setSubmittingRatingMap] = useState({});

  useEffect(() => {
    const fetchBookings = async () => {
      setLoading(true);
      try {
        const res = await api.get('/booking/my-bookings');
        setBookings(res.data.bookings || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load bookings');
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, []);

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      await api.patch(`/booking/${bookingId}/cancel`);
      setBookings((prev) =>
        prev.map((b) => (b._id === bookingId ? { ...b, status: 'cancelled' } : b))
      );
      alert('Booking cancelled successfully.');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel booking');
    }
  };

  const handleCopyOtp = (bookingId, otp) => {
    if (!otp) return;
    navigator.clipboard.writeText(otp.toString());
    setCopiedOtpMap((prev) => ({ ...prev, [bookingId]: true }));
    setTimeout(() => {
      setCopiedOtpMap((prev) => ({ ...prev, [bookingId]: false }));
    }, 2000);
  };

  const handleShareTrackingLink = (bookingId) => {
    const url = `${window.location.origin}/track/${bookingId}`;
    navigator.clipboard.writeText(url);
    setCopiedLinkMap((prev) => ({ ...prev, [bookingId]: true }));
    setTimeout(() => {
      setCopiedLinkMap((prev) => ({ ...prev, [bookingId]: false }));
    }, 2000);
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  const handleRatingSubmit = async (bookingId) => {
    const rating = ratingMap[bookingId];
    const reviewText = reviewMap[bookingId] || '';

    if (!rating) {
      alert('Please select a star rating (1 to 5)');
      return;
    }

    setSubmittingRatingMap((prev) => ({ ...prev, [bookingId]: true }));
    try {
      const res = await api.patch(`/booking/${bookingId}/rate`, {
        rating: Number(rating),
        reviewText: reviewText.trim(),
      });

      setBookings((prev) =>
        prev.map((b) => (b._id === bookingId ? { ...b, rating: res.data.booking.rating, reviewText: res.data.booking.reviewText } : b))
      );
      alert('Thank you for your rating & review!');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to submit rating');
    } finally {
      setSubmittingRatingMap((prev) => ({ ...prev, [bookingId]: false }));
    }
  };

  const getStatusBadgeStyle = (status) => {
    switch (status) {
      case 'cancelled':
        return { background: '#fee2e2', color: '#991b1b', label: 'Cancelled' };
      case 'delivered':
        return { background: '#dcfce7', color: '#166534', label: 'Delivered' };
      case 'unloaded_at_destination':
        return { background: '#f3e8ff', color: '#6b21a8', label: 'At Destination Hub' };
      case 'reached_destination':
        return { background: '#e0e7ff', color: '#3730a3', label: 'Reached Destination' };
      case 'in_transit':
        return { background: '#e0f2fe', color: '#075985', label: 'In Transit' };
      case 'loaded_on_bus':
        return { background: '#ede9fe', color: '#5b21b6', label: 'Loaded on Bus' };
      case 'dropped_at_origin':
        return { background: '#fef3c7', color: '#92400e', label: 'Dropped at Hub' };
      case 'collected':
        return { background: '#fef3c7', color: '#92400e', label: 'Collected' };
      case 'waiting_for_pickup':
        return { background: '#ffedd5', color: '#c2410c', label: 'Waiting for Pickup' };
      case 'booking_confirmed':
      default:
        return { background: '#f1f5f9', color: '#334155', label: 'Booking Confirmed' };
    }
  };

  const renderStepper = (status) => {
    if (status === 'cancelled') return null;

    const getStepIndex = (s) => {
      switch (s) {
        case 'booking_confirmed':
        case 'waiting_for_pickup':
          return 1;
        case 'dropped_at_origin':
        case 'collected':
          return 2;
        case 'loaded_on_bus':
        case 'in_transit':
          return 3;
        case 'unloaded_at_destination':
        case 'reached_destination':
          return 4;
        case 'delivered':
          return 5;
        default:
          return 1;
      }
    };

    const currentStep = getStepIndex(status);

    const steps = [
      { label: 'Booked', icon: '📝' },
      { label: 'Received', icon: '📦' },
      { label: 'In Transit', icon: '🚌' },
      { label: 'At Destination', icon: '📍' },
      { label: 'Delivered', icon: '✅' },
    ];

    return (
      <div style={{ margin: '1rem 0', padding: '0.75rem 0.5rem', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
          {steps.map((step, idx) => {
            const stepNum = idx + 1;
            const isCompleted = stepNum <= currentStep;
            const isCurrent = stepNum === currentStep;

            return (
              <div key={step.label} style={{ flex: 1, textAlign: 'center', zIndex: 1, position: 'relative' }}>
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    background: isCurrent ? '#ea580c' : isCompleted ? '#059669' : '#cbd5e1',
                    color: isCompleted || isCurrent ? '#ffffff' : '#475569',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 4px',
                    fontWeight: 700,
                    fontSize: '0.75rem',
                    boxShadow: isCurrent ? '0 0 0 3px #ffedd5' : 'none',
                  }}
                >
                  {isCompleted && !isCurrent ? '✓' : step.icon}
                </div>
                <span style={{ fontSize: '0.7rem', fontWeight: isCurrent ? 800 : 600, color: isCurrent ? '#ea580c' : isCompleted ? '#1e293b' : '#64748b' }}>
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div>
      {/* CSS print style to print only receipt when modal is active */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-receipt, #printable-receipt * {
            visibility: visible;
          }
          #printable-receipt {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 20px;
            background: #fff !important;
            color: #000 !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <CustomerHeader />

      <div style={{ maxWidth: '850px', margin: '30px auto', padding: '0 1rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#111827', marginBottom: '0.25rem' }}>
          My Parcel Bookings 📦
        </h1>
        <p style={{ color: '#6b7280', fontSize: '0.9375rem', marginBottom: '1.75rem' }}>
          View live tracking status, share receiver links, download receipts, and manage active shipments.
        </p>

        {loading && <p style={{ textAlign: 'center', marginTop: '40px' }}>Loading your bookings...</p>}
        {error && <p style={{ color: '#dc2626', textAlign: 'center', marginTop: '40px' }}>{error}</p>}

        {!loading && !error && bookings.length === 0 && (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: '#fff', borderRadius: '16px', border: '1px solid #e5e7eb', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
            <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>📦🚚</div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#111827', marginBottom: '0.5rem' }}>
              No bookings yet
            </h2>
            <p style={{ color: '#6b7280', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
              You haven't booked any bus parcel deliveries yet. Search available buses to get started!
            </p>
          </div>
        )}

        {bookings.map((booking) => {
          const isPaid = booking.paymentStatus === 'paid';
          const isCash = booking.paymentMethod === 'cash';
          const isCancelled = booking.status === 'cancelled';
          const isDelivered = booking.status === 'delivered';
          const statusBadge = getStatusBadgeStyle(booking.status);

          const pickup = booking.handoverStop?.placeName || 'N/A';
          const destination = booking.collectionStop?.placeName || 'N/A';

          const handoverStop = booking.bus?.stops?.find((s) => s.placeName === booking.handoverStop?.placeName);
          const collectionStop = booking.bus?.stops?.find((s) => s.placeName === booking.collectionStop?.placeName);

          const formattedJourneyDate = booking.bus?.journeyDate
            ? new Date(booking.bus.journeyDate).toLocaleDateString(undefined, {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })
            : 'N/A';

          const isCancellable = booking.status === 'booking_confirmed' || booking.status === 'waiting_for_pickup';
          const isExpanded = !!expandedMap[booking._id];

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
              {/* Header Summary Row — Always visible (Stops, Bus Number, Date, Status & View Details) */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: isExpanded ? '1px solid #e5e7eb' : 'none',
                  paddingBottom: isExpanded ? '0.875rem' : '0',
                  marginBottom: isExpanded ? '1rem' : '0',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 700, color: isCancelled ? '#6b7280' : '#111827' }}>
                    📍 {pickup} <span style={{ color: '#9ca3af', margin: '0 6px' }}>→</span> 🏁 {destination}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#6b7280', marginTop: '4px', fontWeight: 500 }}>
                    🚌 Bus: <strong>{booking.bus?.busNumber || 'N/A'}</strong> | 📅 <strong>Journey Date:</strong> <span style={{ color: '#111827' }}>{formattedJourneyDate}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span
                    style={{
                      background: statusBadge.bg,
                      color: statusBadge.color,
                      borderColor: statusBadge.border,
                      border: '1px solid',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      padding: '3px 10px',
                      borderRadius: '20px',
                    }}
                  >
                    {statusBadge.label}
                  </span>
                  <button
                    type="button"
                    className="mobile-expand-btn"
                    onClick={() => toggleExpand(booking._id)}
                    style={{
                      background: '#f1f5f9',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      padding: '5px 12px',
                      fontSize: '0.8125rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      color: '#ea580c',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    {isExpanded ? 'Hide Details ▲' : 'View Details ▼'}
                  </button>
                </div>
              </div>

              {/* Collapsible Card Details Body - Collapsed by default across all viewports */}
              <div
                className={`booking-card-details ${isExpanded ? 'booking-card-details--open' : ''}`}
                style={{ display: isExpanded ? 'block' : 'none' }}
              >
                <div style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '0.75rem', fontWeight: 600 }}>
                  👨‍✈️ Driver:{' '}
                  {booking.bus?.driver?.name ? (
                    <span>
                      <strong>{booking.bus.driver.name}</strong> —{' '}
                      <a href={`tel:${booking.bus.driver.mobile}`} style={{ color: '#0284c7', textDecoration: 'none', fontWeight: 700 }}>
                        📞 {booking.bus.driver.mobile}
                      </a>
                    </span>
                  ) : (
                    <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>Not assigned yet</span>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  {/* Share Tracking Link Button */}
                  <button
                    onClick={() => handleShareTrackingLink(booking._id)}
                    style={{
                      padding: '4px 12px',
                      background: copiedLinkMap[booking._id] ? '#dcfce7' : '#f1f5f9',
                      color: copiedLinkMap[booking._id] ? '#166534' : '#334155',
                      border: '1px solid #cbd5e1',
                      borderRadius: '20px',
                      fontSize: '0.8125rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    {copiedLinkMap[booking._id] ? '✓ Tracking Link Copied!' : '🔗 Share Tracking Link'}
                  </button>

                  {/* Download / Print Receipt Button (Phase 7 - PAID only) */}
                  {isPaid && (
                    <button
                      onClick={() => setSelectedReceiptBooking(booking)}
                      style={{
                        padding: '4px 12px',
                        background: '#eff6ff',
                        color: '#1d4ed8',
                        border: '1px solid #bfdbfe',
                        borderRadius: '20px',
                        fontSize: '0.8125rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      📄 Receipt
                    </button>
                  )}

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
                    {isPaid ? (isCash ? 'PAID (CASH)' : 'PAID') : isCash ? 'CASH PAYMENT — PAY AT HANDOVER' : 'PAYMENT PENDING'}
                  </span>

                  {/* Status Badge */}
                  <span
                    style={{
                      background: statusBadge.background,
                      color: statusBadge.color,
                      fontSize: '0.8125rem',
                      fontWeight: 700,
                      padding: '4px 12px',
                      borderRadius: '20px',
                      textTransform: 'capitalize',
                    }}
                  >
                    {statusBadge.label}
                  </span>
                </div>

              {/* Progress Stepper */}
              {renderStepper(booking.status)}

              {/* Grid Details */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '0.875rem',
                  marginTop: '1rem',
                }}
              >
                <div style={{ background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '2px' }}>
                    Receiver Information
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#111827' }}>
                    👤 {booking.receiverName}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '2px' }}>
                    <a href={`tel:${booking.receiverMobile}`} style={{ color: '#0284c7', textDecoration: 'none', fontWeight: 600 }}>
                      📞 {booking.receiverMobile}
                    </a>
                  </div>
                  {booking.receiverEmail && (
                    <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '2px' }}>
                      ✉️ {booking.receiverEmail}
                    </div>
                  )}
                </div>

                <div style={{ background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '2px' }}>
                    Parcel Specification
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#111827' }}>
                    📦 {booking.parcelWeight} kg | {booking.parcelSize}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '2px' }}>
                    Type: {booking.parcelType}
                  </div>
                </div>

                <div style={{ background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '2px' }}>
                    Delivery Fare
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '1.15rem', color: '#ea580c' }}>
                    ₹{booking.fare}
                  </div>
                  {booking.distanceKm && (
                    <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '2px' }}>
                      Distance: {booking.distanceKm} km
                    </div>
                  )}
                </div>

                {(handoverStop?.stopType === 'branch' || collectionStop?.stopType === 'branch') && (
                  <div style={{
                    gridColumn: '1 / -1',
                    background: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    borderRadius: '10px',
                    padding: '0.875rem 1rem',
                    fontSize: '0.825rem',
                    color: '#166534',
                  }}>
                    <div style={{ fontWeight: 800, marginBottom: '6px', fontSize: '0.875rem' }}>
                      🏪 Physical Hub Details
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px' }}>
                      {handoverStop?.stopType === 'branch' && handoverStop?.branchSnapshot && (
                        <div>
                          <strong>📍 Drop-off Hub:</strong> {handoverStop.branchSnapshot.branchName || handoverStop.placeName}
                          {handoverStop.branchSnapshot.shopAddress && <div>Address: {handoverStop.branchSnapshot.shopAddress}</div>}
                          {handoverStop.branchSnapshot.contactPersonName && (
                            <div>Contact: {handoverStop.branchSnapshot.contactPersonName} {handoverStop.branchSnapshot.mobile ? `(${handoverStop.branchSnapshot.mobile})` : ''}</div>
                          )}
                        </div>
                      )}
                      {collectionStop?.stopType === 'branch' && collectionStop?.branchSnapshot && (
                        <div>
                          <strong>🏁 Destination Hub:</strong> {collectionStop.branchSnapshot.branchName || collectionStop.placeName}
                          {collectionStop.branchSnapshot.shopAddress && <div>Address: {collectionStop.branchSnapshot.shopAddress}</div>}
                          {collectionStop.branchSnapshot.contactPersonName && (
                            <div>Contact: {collectionStop.branchSnapshot.contactPersonName} {collectionStop.branchSnapshot.mobile ? `(${collectionStop.branchSnapshot.mobile})` : ''}</div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {!isCancelled && (
                  (isPaid || isCash) ? (
                    <div style={{ background: '#ecfdf5', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid #a7f3d0', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#047857', marginBottom: '2px' }}>
                          Delivery OTP
                        </div>
                        <div style={{ fontWeight: 900, fontSize: '1.35rem', color: '#065f46', letterSpacing: '0.12em', fontFamily: 'monospace' }}>
                          🔑 {booking.otp}
                        </div>
                        {booking.receiverEmail && (
                          <div style={{ fontSize: '0.725rem', color: '#047857', marginTop: '4px', fontWeight: 600 }}>
                            ✉️ OTP has also been emailed to <strong>{booking.receiverEmail}</strong>.
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                        <span style={{ fontSize: '0.725rem', color: '#047857' }}>
                          Share with driver at handover
                        </span>
                        <button
                          onClick={() => handleCopyOtp(booking._id, booking.otp)}
                          style={{
                            padding: '2px 8px',
                            background: copiedOtpMap[booking._id] ? '#059669' : '#10b981',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '4px',
                            fontSize: '0.725rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {copiedOtpMap[booking._id] ? '✓ Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ background: '#fffbeb', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid #fde68a', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#b45309', marginBottom: '2px' }}>
                          Payment Required
                        </div>
                        <div style={{ fontSize: '0.85rem', color: '#92400e', fontWeight: 600 }}>
                          Complete payment to generate delivery OTP
                        </div>
                      </div>
                      <button
                        onClick={() => window.location.href = `/customer/payment/${booking._id}`}
                        style={{
                          marginTop: '6px',
                          padding: '6px 12px',
                          background: '#ea580c',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '6px',
                          fontSize: '0.8125rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Pay Online Now →
                      </button>
                    </div>
                  )
                )}
              </div>

              {/* RATING & REVIEW SECTION (Phase 8 - Delivered Bookings) */}
              {isDelivered && (
                <div style={{ marginTop: '1.25rem', padding: '1rem', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  {/* Delivery Photo Proof (Phase 5) */}
                  {booking.deliveryPhoto && (
                    <div style={{ marginBottom: '1rem', background: '#ffffff', padding: '0.75rem', borderRadius: '10px', border: '1px solid #cbd5e1' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#047857', display: 'block', marginBottom: '6px' }}>
                        📷 Verified Delivery Photo Proof:
                      </span>
                      <img
                        src={booking.deliveryPhoto}
                        alt="Delivery Proof"
                        style={{ maxWidth: '220px', maxHeight: '160px', borderRadius: '8px', border: '1px solid #059669', objectFit: 'cover' }}
                      />
                    </div>
                  )}

                  {booking.rating ? (
                    <div>
                      <div style={{ fontSize: '0.8125rem', fontWeight: 800, color: '#0f172a', marginBottom: '4px' }}>
                        ⭐ Your Delivered Rating: {'⭐'.repeat(booking.rating)} ({booking.rating}/5)
                      </div>
                      {booking.reviewText && (
                        <p style={{ fontSize: '0.85rem', color: '#475569', margin: '2px 0 0', fontStyle: 'italic' }}>
                          “{booking.reviewText}”
                        </p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', marginBottom: '8px' }}>
                        ⭐ Rate Your Delivery Experience:
                      </div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRatingMap((prev) => ({ ...prev, [booking._id]: star }))}
                            style={{
                              background: 'none',
                              border: 'none',
                              fontSize: '1.4rem',
                              cursor: 'pointer',
                              opacity: (ratingMap[booking._id] || 0) >= star ? 1 : 0.3,
                              transform: (ratingMap[booking._id] || 0) === star ? 'scale(1.2)' : 'scale(1)',
                              transition: 'all 0.15s ease',
                            }}
                          >
                            ⭐
                          </button>
                        ))}
                        <span style={{ fontSize: '0.8125rem', color: '#64748b', fontWeight: 600 }}>
                          {ratingMap[booking._id] ? `${ratingMap[booking._id]} / 5 Stars` : 'Select stars'}
                        </span>
                      </div>

                      <textarea
                        rows="2"
                        placeholder="Write a short review about the bus driver or delivery speed (optional)..."
                        value={reviewMap[booking._id] || ''}
                        onChange={(e) => setReviewMap({ ...reviewMap, [booking._id]: e.target.value })}
                        style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', marginBottom: '8px' }}
                      />

                      <button
                        onClick={() => handleRatingSubmit(booking._id)}
                        disabled={submittingRatingMap[booking._id]}
                        style={{
                          padding: '6px 14px',
                          background: '#ea580c',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '6px',
                          fontWeight: 700,
                          fontSize: '0.8125rem',
                          cursor: 'pointer',
                        }}
                      >
                        {submittingRatingMap[booking._id] ? 'Submitting...' : 'Submit Review'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Cancel Button */}
              {isCancellable && (
                <div style={{ marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid #e5e7eb', textAlign: 'right' }}>
                  <button
                    onClick={() => handleCancelBooking(booking._id)}
                    style={{
                      padding: '6px 14px',
                      background: '#dc2626',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    🚫 Cancel Booking
                  </button>
                </div>
              )}
              </div>
            </div>
          );
        })}
      </div>

      <style>{`
        .booking-card-details {
          display: none;
        }
        .booking-card-details--open {
          display: block !important;
          animation: fadeIn 0.2s ease-in-out;
        }
        .mobile-expand-btn {
          display: inline-block !important;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* PRINTABLE RECEIPT MODAL (Phase 7) */}
      {selectedReceiptBooking && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.6)',
            zIndex: 999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              maxWidth: '560px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            }}
          >
            <div id="printable-receipt" style={{ padding: '2rem', color: '#0f172a' }}>
              {/* Receipt Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #ea580c', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
                <div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 900, fontFamily: 'Outfit, sans-serif', color: '#ea580c' }}>
                    GoThrough Network
                  </div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 800, color: '#64748b' }}>
                    Official Parcel Shipping Receipt
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#059669', background: '#dcfce7', padding: '3px 10px', borderRadius: '12px' }}>
                    ✓ PAID & CONFIRMED
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                    Method: {selectedReceiptBooking.paymentMethod?.toUpperCase() || 'ONLINE'}
                  </div>
                </div>
              </div>

              {/* Booking Details */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem', fontSize: '0.875rem' }}>
                <div>
                  <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 700 }}>Booking ID</span>
                  <strong style={{ fontFamily: 'monospace' }}>{selectedReceiptBooking._id}</strong>
                </div>
                <div>
                  <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 700 }}>Bus Number</span>
                  <strong>🚌 {selectedReceiptBooking.bus?.busNumber || 'N/A'}</strong>
                </div>
                <div>
                  <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 700 }}>Journey Date</span>
                  <strong>
                    {selectedReceiptBooking.bus?.journeyDate
                      ? new Date(selectedReceiptBooking.bus.journeyDate).toLocaleDateString()
                      : 'N/A'}
                  </strong>
                </div>
                <div>
                  <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 700 }}>Delivery Status</span>
                  <strong style={{ textTransform: 'capitalize', color: '#ea580c' }}>{selectedReceiptBooking.status?.replace(/_/g, ' ')}</strong>
                </div>
              </div>

              {/* Route Stops */}
              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '1.25rem', fontSize: '0.875rem' }}>
                <div style={{ marginBottom: '8px' }}>
                  <span style={{ color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 700 }}>Handover Stop:</span>{' '}
                  <strong>📍 {selectedReceiptBooking.handoverStop?.placeName} ({selectedReceiptBooking.handoverStop?.time})</strong>
                </div>
                <div>
                  <span style={{ color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 700 }}>Collection Stop:</span>{' '}
                  <strong>🏁 {selectedReceiptBooking.collectionStop?.placeName} ({selectedReceiptBooking.collectionStop?.time})</strong>
                </div>
              </div>

              {/* Receiver & Parcel Specs */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem', fontSize: '0.875rem' }}>
                <div>
                  <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 700 }}>Receiver Name</span>
                  <strong>👤 {selectedReceiptBooking.receiverName}</strong> ({selectedReceiptBooking.receiverMobile})
                </div>
                <div>
                  <span style={{ color: '#64748b', display: 'block', fontSize: '0.75rem', textTransform: 'uppercase', fontWeight: 700 }}>Parcel Specs</span>
                  <strong>📦 {selectedReceiptBooking.parcelWeight} kg ({selectedReceiptBooking.parcelSize})</strong>
                </div>
              </div>

              {/* Fare Total Banner */}
              <div style={{ borderTop: '2px dashed #cbd5e1', paddingTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>Total Delivery Fare Paid:</span>
                <span style={{ fontSize: '1.6rem', fontWeight: 900, color: '#ea580c' }}>₹{selectedReceiptBooking.fare}</span>
              </div>
            </div>

            {/* Modal Actions (Hidden during print) */}
            <div className="no-print" style={{ padding: '1rem 1.5rem', background: '#f8fafc', borderTop: '1px solid #e2e8f0', borderRadius: '0 0 16px 16px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setSelectedReceiptBooking(null)}
                style={{ padding: '8px 16px', background: '#e2e8f0', color: '#334155', border: 'none', borderRadius: '8px', fontWeight: 700, fontSize: '0.875rem', cursor: 'pointer' }}
              >
                Close
              </button>
              <button
                onClick={handlePrintReceipt}
                style={{ padding: '8px 18px', background: '#ea580c', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: 800, fontSize: '0.875rem', cursor: 'pointer' }}
              >
                🖨️ Print / Save as PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}