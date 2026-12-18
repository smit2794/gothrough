import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import CustomerHeader from './CustomerHeader';
import './BusDetail.css';

export default function BusDetail() {
  const { busId } = useParams();
  const navigate = useNavigate();

  const [bus, setBus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  const [handoverStopId, setHandoverStopId] = useState('');
  const [collectionStopId, setCollectionStopId] = useState('');
  const [selectionError, setSelectionError] = useState('');

  const [formData, setFormData] = useState({
    parcelWeight: '',
    parcelSize: 'small',
    parcelType: 'document',
    receiverName: '',
    receiverMobile: '',
    receiverEmail: '',
  });

  const [savedReceivers, setSavedReceivers] = useState([]);
  const [selectedReceiverId, setSelectedReceiverId] = useState('');
  const [shouldSaveReceiver, setShouldSaveReceiver] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [maxWeight, setMaxWeight] = useState(50);
  const [acceptingBookings, setAcceptingBookings] = useState(true);

  useEffect(() => {
    const getSettings = async () => {
      try {
        const res = await api.get('/admin/public-settings');
        if (res.data?.settings?.maxParcelWeightKg) {
          setMaxWeight(res.data.settings.maxParcelWeightKg);
        }
      } catch {}
    };
    getSettings();
  }, []);

  useEffect(() => {
    const getBusDetail = async () => {
      setLoading(true);
      setFetchError('');
      try {
        const res = await api.get(`/bus/${busId}`);
        setBus(res.data.bus);
        setAcceptingBookings(res.data.acceptingBookings !== false);
      } catch (err) {
        setFetchError(err.response?.data?.message || 'Failed to fetch bus details');
      } finally {
        setLoading(false);
      }
    };

    const getSavedReceivers = async () => {
      try {
        const res = await api.get('/saved-receiver/my-receivers');
        setSavedReceivers(res.data.receivers || []);
      } catch {
        // Ignore if error
      }
    };

    getBusDetail();
    getSavedReceivers();
  }, [busId]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSelectHandover = (stopId) => {
    setHandoverStopId(stopId);
    validateSelection(stopId, collectionStopId);
  };

  const handleSelectCollection = (stopId) => {
    setCollectionStopId(stopId);
    validateSelection(handoverStopId, stopId);
  };

  const validateSelection = (hId, cId) => {
    setSelectionError('');
    if (!hId || !cId) return;

    if (hId === cId) {
      setSelectionError('Handover and collection stops must be different.');
      return;
    }

    if (!bus || !bus.stops) return;

    const handoverStop = bus.stops.find((s) => s._id === hId);
    const collectionStop = bus.stops.find((s) => s._id === cId);

    if (handoverStop && getStopBookingState(handoverStop, bus.journeyDate) !== 'bookable') {
      setSelectionError('Selected handover stop is no longer bookable (passed or < 30 min away).');
      return;
    }

    if (collectionStop && getStopBookingState(collectionStop, bus.journeyDate) !== 'bookable') {
      setSelectionError('Selected collection stop is no longer bookable (passed or < 30 min away).');
      return;
    }

    const handoverIndex = bus.stops.findIndex((s) => s._id === hId);
    const collectionIndex = bus.stops.findIndex((s) => s._id === cId);

    if (handoverIndex >= collectionIndex) {
      setSelectionError('Collection stop must come AFTER handover stop along the route.');
    }
  };

  const handleQuickSelectReceiver = (receiverId) => {
    setSelectedReceiverId(receiverId);
    if (!receiverId) return;
    const selected = savedReceivers.find((r) => r._id === receiverId);
    if (selected) {
      setFormData((prev) => ({
        ...prev,
        receiverName: selected.name,
        receiverMobile: selected.mobile,
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!handoverStopId || !collectionStopId || selectionError) {
      setFormError('Please select valid handover and collection stops.');
      return;
    }

    if (!formData.receiverMobile || !/^\d{10}$/.test(formData.receiverMobile.trim())) {
      setFormError('Receiver mobile number must be a valid 10-digit number.');
      return;
    }

    setSubmitting(true);

    try {
      await api.post('/booking/create', {
        busId,
        handoverStopId,
        collectionStopId,
        parcelWeight: Number(formData.parcelWeight),
        parcelSize: formData.parcelSize,
        parcelType: formData.parcelType,
        receiverName: formData.receiverName.trim(),
        receiverMobile: formData.receiverMobile.trim(),
        receiverEmail: formData.receiverEmail.trim() || null,
      });

      // Side effect: Save receiver if checkbox was checked
      if (shouldSaveReceiver && formData.receiverName && formData.receiverMobile) {
        api.post('/saved-receiver/create', {
          name: formData.receiverName.trim(),
          mobile: formData.receiverMobile.trim(),
        }).catch(() => {});
      }

      // Navigate directly to My Bookings (payment happens at branch/roadside handover)
      navigate('/customer/my-bookings');
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create booking.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div><CustomerHeader /><p style={{ textAlign: 'center', marginTop: '40px' }}>Loading bus details...</p></div>;
  if (fetchError) return <div><CustomerHeader /><p style={{ color: 'red', textAlign: 'center', marginTop: '40px' }}>{fetchError}</p></div>;
  if (!bus) return null;

  const handoverStop = bus.stops.find((s) => s._id === handoverStopId);
  const collectionStop = bus.stops.find((s) => s._id === collectionStopId);
  const isSelectionValid = handoverStop && collectionStop && !selectionError;

  let distanceKm = 0;
  let estimatedFare = 0;
  if (isSelectionValid) {
    distanceKm = Math.abs(collectionStop.distanceFromStartKm - handoverStop.distanceFromStartKm);
    estimatedFare = distanceKm * 5;
  }

  const formattedJourneyDate = bus.journeyDate
    ? new Date(bus.journeyDate).toLocaleDateString(undefined, {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '';

  const getStopBookingState = (stop, journeyDate) => {
    const timeStr = stop.liveUpdate?.actualTime || stop.time;
    if (!timeStr || !journeyDate) return 'bookable';
    const [h, m] = timeStr.split(':').map(Number);
    if (isNaN(h) || isNaN(m)) return 'bookable';
    const stopDateTime = new Date(journeyDate);
    stopDateTime.setHours(h, m, 0, 0);

    const diffMs = stopDateTime.getTime() - Date.now();
    if (diffMs < 0) return 'passed';
    if (diffMs < 30 * 60 * 1000) return 'closed'; // Less than 30 mins away
    return 'bookable';
  };

  const hasValidRoutePair = bus?.stops?.some((handoverStop, hIdx) => {
    if (getStopBookingState(handoverStop, bus.journeyDate) !== 'bookable') return false;
    return bus.stops.some((collectionStop, cIdx) => {
      if (cIdx <= hIdx) return false;
      return getStopBookingState(collectionStop, bus.journeyDate) === 'bookable';
    });
  });

  return (
    <div>
      <CustomerHeader />

      <div className="bus-detail-container">
        {/* Back Button */}
        <button onClick={() => navigate(-1)} className="btn-back-link">
          ← Back
        </button>

        {/* Header Summary Card */}
        <div className="bus-header-card">
          <div className="bus-header-left">
            <span className="bus-number-badge">
              🚌 {bus.busNumber}{' '}
              {bus.status === 'in_progress' && (
                <span style={{ background: '#dbeafe', color: '#1e40af', fontSize: '0.75rem', fontWeight: 800, padding: '2px 8px', borderRadius: '12px', marginLeft: '6px' }}>
                  En Route
                </span>
              )}
            </span>
            <h1 className="bus-title">{bus.operator?.name || 'Scheduled Bus Journey'}</h1>
            <p className="bus-subtitle">
              📅 <strong>Journey Date:</strong> {formattedJourneyDate}
            </p>
          </div>
          <div className="bus-header-right">
            <span className="capacity-badge">
              Total Stops: {bus.stops?.length || 0}
            </span>
          </div>
        </div>

        {/* Operator Low-Balance / Not Accepting Bookings Banner */}
        {!acceptingBookings && (
          <div style={{ background: '#fef2f2', border: '1.5px solid #fca5a5', borderRadius: '14px', padding: '1.25rem', marginBottom: '1.5rem' }}>
            <h3 style={{ color: '#991b1b', margin: '0 0 4px', fontSize: '1.05rem', fontWeight: 800 }}>
              🚫 Bookings Temporarily Unavailable
            </h3>
            <p style={{ color: '#7f1d1d', margin: 0, fontSize: '0.9rem' }}>
              This operator is not accepting new bookings right now.
            </p>
          </div>
        )}

        {/* Route Exhaustion Warning */}
        {!hasValidRoutePair && (
          <div style={{ background: '#fef2f2', border: '1.5px solid #fca5a5', borderRadius: '14px', padding: '1.25rem', marginBottom: '1.5rem' }}>
            <h3 style={{ color: '#991b1b', margin: '0 0 4px', fontSize: '1.05rem', fontWeight: 800 }}>
              ⚠️ Pickup Handover Stops Expired
            </h3>
            <p style={{ color: '#7f1d1d', margin: 0, fontSize: '0.9rem' }}>
              All handover pickup stops for this bus journey have already passed. This bus can no longer accept new parcel bookings for its remaining route.
            </p>
          </div>
        )}

        {/* Route Stops Stepper Section */}
        <div className="stops-section">
          <h2 className="stops-section-title">Select Handover & Collection Stops</h2>
          <p className="stops-section-desc">
            Choose where you will hand over the parcel and where the receiver will collect it.
          </p>

          {selectionError && <div className="selection-error-banner">{selectionError}</div>}

          <div className="route-timeline">
            <div className="timeline-line" />
            <div className="stops-list">
              {bus.stops.map((stop, index) => {
                const isHandover = stop._id === handoverStopId;
                const isCollection = stop._id === collectionStopId;
                const bookingState = getStopBookingState(stop, bus.journeyDate);
                const isNotBookable = bookingState !== 'bookable';

                let nodeClass = 'timeline-node';
                if (isHandover) nodeClass += ' timeline-node--handover';
                if (isCollection) nodeClass += ' timeline-node--collection';
                if (bookingState === 'passed') nodeClass += ' timeline-node--passed';

                return (
                  <div key={stop._id} className="stop-card" style={{ opacity: isNotBookable ? 0.75 : 1 }}>
                    <div className={nodeClass}>{index + 1}</div>
                    <div className="stop-info">
                      <div className="stop-place">{stop.placeName}</div>
                      <div className="stop-time">
                        {stop.liveUpdate?.actualTime ? (
                          <span style={{ color: '#ea580c', fontWeight: 700 }}>
                            ⚡ Live: {stop.liveUpdate.actualTime} {stop.liveUpdate.note ? `(${stop.liveUpdate.note})` : ''}
                          </span>
                        ) : (
                          <span>⏱ Scheduled: {stop.time}</span>
                        )}
                        {bookingState === 'passed' && (
                          <span style={{ color: '#dc2626', fontSize: '0.75rem', fontWeight: 800, marginLeft: '6px' }}>
                            (Already Departed)
                          </span>
                        )}
                        {bookingState === 'closed' && (
                          <span style={{ color: '#d97706', fontSize: '0.75rem', fontWeight: 800, marginLeft: '6px' }}>
                            (Booking Closed &lt; 30 min)
                          </span>
                        )}
                      </div>
                      <div className="stop-km">{stop.distanceFromStartKm} km from start</div>
                    </div>
                    <div className="stop-actions">
                      {isNotBookable ? (
                        bookingState === 'passed' ? (
                          <span style={{ background: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5', padding: '6px 12px', borderRadius: '6px', fontSize: '0.8125rem', fontWeight: 700 }}>
                            Passed / Departed
                          </span>
                        ) : (
                          <span style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a', padding: '6px 12px', borderRadius: '6px', fontSize: '0.8125rem', fontWeight: 700 }}>
                            Booking Closed (&lt; 30 min)
                          </span>
                        )
                      ) : (
                        <>
                          {isHandover ? (
                            <span className="stop-badge stop-badge--handover">Handover Point</span>
                          ) : (
                            <button
                              type="button"
                              className="stop-select-btn stop-select-btn--outline-handover"
                              onClick={() => handleSelectHandover(stop._id)}
                            >
                              Select Handover
                            </button>
                          )}

                          {isCollection ? (
                            <span className="stop-badge stop-badge--collection">Collection Point</span>
                          ) : (
                            <button
                              type="button"
                              className="stop-select-btn stop-select-btn--outline-collection"
                              onClick={() => handleSelectCollection(stop._id)}
                            >
                              Select Collection
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Fare Estimate Banner */}
        {isSelectionValid && (
          <div className="fare-estimate-box">
            <div className="fare-estimate-details">
              <span className="fare-distance">
                Route Distance: <strong>{distanceKm} km</strong> ({handoverStop.placeName} → {collectionStop.placeName})
              </span>
              <span className="fare-distance">Rate: ₹5/km</span>
            </div>
            <div className="fare-amount">₹{estimatedFare}</div>
          </div>
        )}

        {/* Booking Form (Visible once stops are selected) */}
        {isSelectionValid && (
          <form className="booking-form" onSubmit={handleSubmit}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Parcel & Receiver Details</h2>

            {formError && <p style={{ color: 'red', fontSize: '0.875rem' }}>{formError}</p>}

            {/* Saved Receivers Quick-Select */}
            {savedReceivers.length > 0 && (
              <div style={{ marginBottom: '1.25rem', background: '#f8fafc', padding: '0.875rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                <label className="form-label" style={{ fontWeight: 700, color: '#ea580c' }}>
                  ⚡ Quick Select Saved Receiver
                </label>
                <select
                  className="form-control"
                  value={selectedReceiverId}
                  onChange={(e) => handleQuickSelectReceiver(e.target.value)}
                >
                  <option value="">-- Choose from saved receivers --</option>
                  {savedReceivers.map((r) => (
                    <option key={r._id} value={r._id}>
                      👤 {r.name} ({r.mobile})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="parcelWeight">
                  Parcel Weight (kg) *
                </label>
                <input
                  id="parcelWeight"
                  name="parcelWeight"
                  type="number"
                  min="0.1"
                  step="0.1"
                  className="form-control"
                  placeholder="e.g. 2.5"
                  value={formData.parcelWeight}
                  onChange={handleChange}
                  required
                />
                <span style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px', display: 'block', fontWeight: 600 }}>
                  ℹ️ Maximum weight limit: {maxWeight} kg
                </span>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="parcelSize">
                  Parcel Size *
                </label>
                <select
                  id="parcelSize"
                  name="parcelSize"
                  className="form-control"
                  value={formData.parcelSize}
                  onChange={handleChange}
                  required
                >
                  <option value="small">Small (fits in backpack)</option>
                  <option value="medium">Medium (shoebox size)</option>
                  <option value="large">Large (suitcase size)</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="parcelType">
                  Parcel Category *
                </label>
                <select
                  id="parcelType"
                  name="parcelType"
                  className="form-control"
                  value={formData.parcelType}
                  onChange={handleChange}
                  required
                >
                  <option value="document">Document</option>
                  <option value="gift">Gift</option>
                  <option value="clothes">Clothes</option>
                  <option value="electronics">Electronics</option>
                  <option value="medicine">Medicine</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="receiverName">
                  Receiver Name *
                </label>
                <input
                  id="receiverName"
                  name="receiverName"
                  type="text"
                  className="form-control"
                  placeholder="Full name of receiver"
                  value={formData.receiverName}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="receiverMobile">
                Receiver Mobile Number *
              </label>
              <input
                id="receiverMobile"
                name="receiverMobile"
                type="tel"
                maxLength={10}
                className="form-control"
                placeholder="10-digit mobile number"
                value={formData.receiverMobile}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                  setFormData({ ...formData, receiverMobile: val });
                }}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="receiverEmail">
                Receiver Email (optional — OTP will be emailed if provided)
              </label>
              <input
                id="receiverEmail"
                name="receiverEmail"
                type="email"
                className="form-control"
                placeholder="receiver@example.com (optional)"
                value={formData.receiverEmail}
                onChange={handleChange}
              />
            </div>

            {/* Save Receiver Checkbox */}
            <div style={{ marginTop: '0.75rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                id="shouldSaveReceiver"
                type="checkbox"
                checked={shouldSaveReceiver}
                onChange={(e) => setShouldSaveReceiver(e.target.checked)}
                style={{ width: '16px', height: '16px', accentColor: '#ea580c', cursor: 'pointer' }}
              />
              <label htmlFor="shouldSaveReceiver" style={{ fontSize: '0.875rem', color: '#334155', fontWeight: 600, cursor: 'pointer' }}>
                Save this receiver for next time
              </label>
            </div>

            <div
              style={{
                background: '#fffbeb',
                border: '1px solid #fde68a',
                color: '#92400e',
                borderRadius: '10px',
                padding: '0.75rem 1rem',
                fontSize: '0.85rem',
                fontWeight: 600,
                marginBottom: '1rem',
              }}
            >
              💵 <strong>Pay at Branch / Handover:</strong> No online payment required. Pay{' '}
              <strong>₹{estimatedFare}</strong> (Cash or UPI) at the origin branch when you drop off the parcel
              {handoverStop?.stopType !== 'branch' ? ' (or directly to the driver for mid-road stops)' : ''}. Your delivery OTP will be visible immediately.
            </div>

            <button
              type="submit"
              className="submit-booking-btn"
              disabled={submitting || !acceptingBookings}
            >
              {!acceptingBookings
                ? 'This operator is not accepting new bookings right now'
                : submitting
                ? 'Confirming Booking...'
                : `Confirm Booking (Pay ₹${estimatedFare} at Drop-off)`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
