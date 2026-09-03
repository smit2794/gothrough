import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';

export default function TrackParcel() {
  const { bookingId } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchPublicTracking = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/booking/track/${bookingId}`);
        setBooking(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load tracking information for this parcel');
      } finally {
        setLoading(false);
      }
    };

    if (bookingId) {
      fetchPublicTracking();
    }
  }, [bookingId]);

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
      <div style={{ margin: '1.25rem 0', padding: '1rem 0.5rem', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
          {steps.map((step, idx) => {
            const stepNum = idx + 1;
            const isCompleted = stepNum <= currentStep;
            const isCurrent = stepNum === currentStep;

            return (
              <div key={step.label} style={{ flex: 1, textAlign: 'center', zIndex: 1, position: 'relative' }}>
                <div
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    background: isCurrent ? '#ea580c' : isCompleted ? '#059669' : '#e2e8f0',
                    color: isCompleted || isCurrent ? '#ffffff' : '#64748b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 6px',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    boxShadow: isCurrent ? '0 0 0 4px #ffedd5' : 'none',
                  }}
                >
                  {isCompleted && !isCurrent ? '✓' : step.icon}
                </div>
                <span style={{ fontSize: '0.75rem', fontWeight: isCurrent ? 800 : 600, color: isCurrent ? '#ea580c' : isCompleted ? '#0f172a' : '#64748b' }}>
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const formattedJourneyDate = booking?.journeyDate
    ? new Date(booking.journeyDate).toLocaleDateString(undefined, {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'N/A';

  const isCancelled = booking?.status === 'cancelled';

  const handoverStopDetails = booking?.stops?.find((s) => s.placeName === booking?.handoverStop?.placeName);
  const collectionStopDetails = booking?.stops?.find((s) => s.placeName === booking?.collectionStop?.placeName);

  return (
    <div style={{ minHeight: '100dvh', background: '#f8fafc' }}>
      {/* Simple Header */}
      <header style={{ background: '#0f172a', color: '#ffffff', padding: '1rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', textDecoration: 'none', color: '#ffffff' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#ea580c', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
              🚌
            </div>
            <span style={{ fontSize: '1.25rem', fontWeight: 900, fontFamily: 'Outfit, sans-serif' }}>GoThrough</span>
          </Link>
          <span style={{ fontSize: '0.8125rem', color: '#94a3b8', background: 'rgba(255,255,255,0.08)', padding: '4px 12px', borderRadius: '14px', fontWeight: 600 }}>
            Public Receiver Tracking
          </span>
        </div>
      </header>

      <div style={{ maxWidth: '750px', margin: '40px auto', padding: '0 1rem' }}>
        {loading && <p style={{ textAlign: 'center', marginTop: '40px' }}>Loading live parcel tracking status...</p>}
        {error && (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', background: '#ffffff', borderRadius: '16px', border: '1px solid #fee2e2' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>⚠️</div>
            <p style={{ fontSize: '1.1rem', fontWeight: 700, color: '#dc2626', marginBottom: '0.5rem' }}>{error}</p>
            <p style={{ color: '#64748b', fontSize: '0.9rem' }}>Please verify the tracking link or ask the sender for an updated link.</p>
          </div>
        )}

        {!loading && !error && booking && (
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '20px', padding: '1.75rem', boxShadow: '0 8px 24px rgba(0,0,0,0.05)' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ fontSize: '0.78125rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#ea580c', fontWeight: 800 }}>
                  Live Parcel Status
                </div>
                <h1 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0f172a', margin: '2px 0 0' }}>
                  🚌 Bus {booking.busNumber}
                </h1>
                <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '2px' }}>
                  📅 Journey Date: <strong style={{ color: '#0f172a' }}>{formattedJourneyDate}</strong>
                </div>
              </div>

              <span
                style={{
                  background: isCancelled ? '#fee2e2' : booking.status === 'delivered' ? '#dcfce7' : '#fef3c7',
                  color: isCancelled ? '#991b1b' : booking.status === 'delivered' ? '#166534' : '#92400e',
                  fontSize: '0.85rem',
                  fontWeight: 800,
                  padding: '6px 14px',
                  borderRadius: '20px',
                  textTransform: 'capitalize',
                }}
              >
                {booking.status?.replace(/_/g, ' ')}
              </span>
            </div>

            {/* Stepper */}
            {renderStepper(booking.status)}

            {/* Route Stops */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '1.25rem' }}>
              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b' }}>
                    📍 Handover Stop (Origin)
                  </span>
                  {handoverStopDetails?.stopType === 'branch' ? (
                    <span style={{ background: '#dcfce7', color: '#166534', fontSize: '0.7rem', fontWeight: 800, padding: '2px 8px', borderRadius: '10px' }}>
                      🏢 Branch Hub
                    </span>
                  ) : (
                    <span style={{ background: '#e0f2fe', color: '#0369a1', fontSize: '0.7rem', fontWeight: 800, padding: '2px 8px', borderRadius: '10px' }}>
                      🛣️ Mid-Road Stop
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                  {booking.handoverStop?.placeName}
                </div>
                <div style={{ fontSize: '0.825rem', color: '#64748b', marginTop: '2px' }}>
                  Scheduled: {booking.handoverStop?.time}
                </div>

                {handoverStopDetails?.stopType === 'branch' && handoverStopDetails?.branchSnapshot && (
                  <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px dashed #cbd5e1', fontSize: '0.8rem', color: '#334155' }}>
                    <div><strong>Drop-off Hub:</strong> {handoverStopDetails.branchSnapshot.branchName || handoverStopDetails.placeName}</div>
                    {handoverStopDetails.branchSnapshot.shopAddress && (
                      <div style={{ color: '#475569', marginTop: '2px' }}>📍 {handoverStopDetails.branchSnapshot.shopAddress}</div>
                    )}
                    {handoverStopDetails.branchSnapshot.contactPersonName && (
                      <div style={{ color: '#475569', marginTop: '2px' }}>
                        👤 Contact: {handoverStopDetails.branchSnapshot.contactPersonName} {handoverStopDetails.branchSnapshot.mobile ? `(${handoverStopDetails.branchSnapshot.mobile})` : ''}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b' }}>
                    🏁 Collection Stop (Destination)
                  </span>
                  {collectionStopDetails?.stopType === 'branch' ? (
                    <span style={{ background: '#ede9fe', color: '#6d28d9', fontSize: '0.7rem', fontWeight: 800, padding: '2px 8px', borderRadius: '10px' }}>
                      🏢 Branch Hub
                    </span>
                  ) : (
                    <span style={{ background: '#e0f2fe', color: '#0369a1', fontSize: '0.7rem', fontWeight: 800, padding: '2px 8px', borderRadius: '10px' }}>
                      🛣️ Mid-Road Stop
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                  {booking.collectionStop?.placeName}
                </div>
                <div style={{ fontSize: '0.825rem', color: '#64748b', marginTop: '2px' }}>
                  Scheduled: {booking.collectionStop?.time}
                </div>

                {collectionStopDetails?.stopType === 'branch' && collectionStopDetails?.branchSnapshot && (
                  <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px dashed #cbd5e1', fontSize: '0.8rem', color: '#334155' }}>
                    <div><strong>Pick up from:</strong> {collectionStopDetails.branchSnapshot.branchName || collectionStopDetails.placeName}</div>
                    {collectionStopDetails.branchSnapshot.shopAddress && (
                      <div style={{ color: '#475569', marginTop: '2px' }}>📍 {collectionStopDetails.branchSnapshot.shopAddress}</div>
                    )}
                    {collectionStopDetails.branchSnapshot.contactPersonName && (
                      <div style={{ color: '#475569', marginTop: '2px' }}>
                        👤 Contact: {collectionStopDetails.branchSnapshot.contactPersonName} {collectionStopDetails.branchSnapshot.mobile ? `(${collectionStopDetails.branchSnapshot.mobile})` : ''}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Cancellation Notice if Cancelled */}
            {isCancelled && (
              <div style={{ marginTop: '1.25rem', padding: '1rem', background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '12px', color: '#991b1b', fontSize: '0.875rem' }}>
                <strong>🚫 Parcel Delivery Cancelled</strong>
                {booking.refundNote && <div style={{ marginTop: '4px', fontSize: '0.8125rem' }}>{booking.refundNote}</div>}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
