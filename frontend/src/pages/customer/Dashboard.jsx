import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import CustomerHeader from './CustomerHeader';
import './SearchBuses.css';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [fromLocation, setFromLocation] = useState(location.state?.from || '');
  const [toLocation, setToLocation] = useState(location.state?.to || '');
  const [journeyDate, setJourneyDate] = useState(new Date().toISOString().split('T')[0]);
  const [buses, setBuses] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Autocomplete dropdown focus states
  const [showFromSuggestions, setShowFromSuggestions] = useState(false);
  const [showToSuggestions, setShowToSuggestions] = useState(false);

  const searchBoxRef = useRef(null);

  // Extract unique place names from currently loaded buses for client-side autocomplete
  const availablePlaces = useMemo(() => {
    const set = new Set();
    buses.forEach((b) => {
      b.stops?.forEach((s) => {
        if (s.placeName) set.add(s.placeName.trim());
      });
    });
    return Array.from(set).sort();
  }, [buses]);

  const fromSuggestions = useMemo(() => {
    if (!fromLocation.trim()) return [];
    const lower = fromLocation.toLowerCase();
    return availablePlaces.filter((p) => p.toLowerCase().includes(lower) && p.toLowerCase() !== lower);
  }, [fromLocation, availablePlaces]);

  const toSuggestions = useMemo(() => {
    if (!toLocation.trim()) return [];
    const lower = toLocation.toLowerCase();
    return availablePlaces.filter((p) => p.toLowerCase().includes(lower) && p.toLowerCase() !== lower);
  }, [toLocation, availablePlaces]);

  // Fetch default buses (Today + Tomorrow scheduled journeys) on page load
  const fetchDefaultBuses = async () => {
    setLoading(true);
    setError('');
    setHasSearched(false);
    try {
      const res = await api.get('/bus/available');
      setBuses(res.data.buses || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load default bus journeys');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initialFrom = location.state?.from || '';
    const initialTo = location.state?.to || '';
    if (initialFrom || initialTo) {
      setFromLocation(initialFrom);
      setToLocation(initialTo);
      fetchBuses(initialFrom, initialTo, journeyDate);
    } else {
      fetchDefaultBuses();
    }
  }, [location.state]);

  // Close suggestions dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setShowFromSuggestions(false);
        setShowToSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Live Debounced Search Effect (Phase 8)
  const isInitialMount = useRef(true);
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    const timer = setTimeout(() => {
      if (fromLocation.trim() || toLocation.trim()) {
        fetchBuses(fromLocation, toLocation, journeyDate);
      } else if (hasSearched) {
        fetchDefaultBuses();
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [fromLocation, toLocation, journeyDate]);

  const fetchBuses = async (from = '', to = '', selectedDate = journeyDate) => {
    setLoading(true);
    setError('');
    setHasSearched(true);
    setShowFromSuggestions(false);
    setShowToSuggestions(false);
    try {
      const searchTerm = from || to || '';
      const params = {};
      if (searchTerm) params.place = searchTerm;
      if (selectedDate) params.date = selectedDate;

      const res = await api.get('/bus/available', { params });
      let result = res.data.buses || [];

      if (from && to) {
        const fromLower = from.toLowerCase();
        const toLower = to.toLowerCase();
        result = result.filter((b) =>
          b.stops?.some((s) => s.placeName.toLowerCase().includes(fromLower)) &&
          b.stops?.some((s) => s.placeName.toLowerCase().includes(toLower))
        );
      }
      setBuses(result);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load buses');
    } finally {
      setLoading(false);
    }
  };

  const handleSwap = () => {
    setFromLocation(toLocation);
    setToLocation(fromLocation);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchBuses(fromLocation, toLocation, journeyDate);
  };

  const calculateBusFareEstimate = (stops = []) => {
    if (!stops || stops.length < 2) return { minFare: 50, maxFare: 150 };

    let minGap = Infinity;
    for (let i = 0; i < stops.length - 1; i++) {
      const gap = Math.abs(stops[i + 1].distanceFromStartKm - stops[i].distanceFromStartKm);
      if (gap > 0 && gap < minGap) minGap = gap;
    }
    if (minGap === Infinity) minGap = 10;

    const minFare = Math.max(30, minGap * 5);
    const totalDist = Math.abs(stops[stops.length - 1].distanceFromStartKm - stops[0].distanceFromStartKm);
    const maxFare = Math.max(minFare, totalDist * 5);

    return { minFare, maxFare };
  };

  return (
    <div>
      <CustomerHeader />

      <div className="search-buses-container">
        {/* Track My Parcel Quick Banner */}
        <div
          style={{
            background: 'linear-gradient(135deg, #1e293b, #0f172a)',
            color: '#ffffff',
            padding: '1rem 1.5rem',
            borderRadius: '14px',
            marginBottom: '1.5rem',
            display: 'flex',
            justify: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
            boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
          }}
        >
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#f8fafc' }}>
              📦 Have active parcel bookings?
            </div>
            <div style={{ fontSize: '0.875rem', color: '#cbd5e1', marginTop: '2px' }}>
              Track live pickup timers, arrival updates, and OTPs on your bookings page.
            </div>
          </div>
          <Link
            to="/customer/my-bookings"
            style={{
              padding: '8px 16px',
              background: '#ea580c',
              color: '#ffffff',
              borderRadius: '8px',
              fontWeight: 700,
              textDecoration: 'none',
              fontSize: '0.875rem',
              whiteSpace: 'nowrap',
            }}
          >
            Track My Bookings →
          </Link>
        </div>

        <h1 className="search-buses-title">Welcome, {user?.name || 'Customer'}! 👋</h1>
        <p className="search-buses-subtitle">Search bus routes and book parcel delivery instantly across cities</p>

        <form onSubmit={handleSearch} className="search-card-form" ref={searchBoxRef}>
          <div className="search-card" style={{ position: 'relative' }}>
            {/* From Section */}
            <div className="search-card-section" style={{ position: 'relative' }}>
              <label className="search-card-label" htmlFor="from-input">From</label>
              <input
                id="from-input"
                type="text"
                className="search-card-input"
                placeholder="Enter pickup city/stop"
                value={fromLocation}
                onChange={(e) => {
                  setFromLocation(e.target.value);
                  setShowFromSuggestions(true);
                }}
                onFocus={() => setShowFromSuggestions(true)}
                autoComplete="off"
              />

              {/* From Autocomplete Dropdown */}
              {showFromSuggestions && fromSuggestions.length > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    boxShadow: '0 6px 16px rgba(0,0,0,0.12)',
                    zIndex: 100,
                    maxHeight: '180px',
                    overflowY: 'auto',
                    marginTop: '4px',
                  }}
                >
                  {fromSuggestions.map((place) => (
                    <div
                      key={place}
                      onClick={() => {
                        setFromLocation(place);
                        setShowFromSuggestions(false);
                      }}
                      style={{
                        padding: '8px 12px',
                        cursor: 'pointer',
                        fontSize: '0.875rem',
                        color: '#1e293b',
                        borderBottom: '1px solid #f1f5f9',
                      }}
                      onMouseDown={(e) => e.preventDefault()}
                    >
                      📍 {place}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Swap Button */}
            <button
              type="button"
              className="search-swap-btn"
              onClick={handleSwap}
              title="Swap From and To locations"
            >
              ⇄
            </button>

            {/* To Section */}
            <div className="search-card-section" style={{ position: 'relative' }}>
              <label className="search-card-label" htmlFor="to-input">To</label>
              <input
                id="to-input"
                type="text"
                className="search-card-input"
                placeholder="Enter destination city/stop"
                value={toLocation}
                onChange={(e) => {
                  setToLocation(e.target.value);
                  setShowToSuggestions(true);
                }}
                onFocus={() => setShowToSuggestions(true)}
                autoComplete="off"
              />

              {/* To Autocomplete Dropdown */}
              {showToSuggestions && toSuggestions.length > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    background: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '8px',
                    boxShadow: '0 6px 16px rgba(0,0,0,0.12)',
                    zIndex: 100,
                    maxHeight: '180px',
                    overflowY: 'auto',
                    marginTop: '4px',
                  }}
                >
                  {toSuggestions.map((place) => (
                    <div
                      key={place}
                      onClick={() => {
                        setToLocation(place);
                        setShowToSuggestions(false);
                      }}
                      style={{
                        padding: '8px 12px',
                        cursor: 'pointer',
                        fontSize: '0.875rem',
                        color: '#1e293b',
                        borderBottom: '1px solid #f1f5f9',
                      }}
                      onMouseDown={(e) => e.preventDefault()}
                    >
                      🏁 {place}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Date Section */}
            <div className="search-card-section">
              <label className="search-card-label" htmlFor="date-input">Date of Journey</label>
              <input
                id="date-input"
                type="date"
                className="search-card-input"
                value={journeyDate}
                onChange={(e) => setJourneyDate(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" className="search-submit-btn">
            Search Buses
          </button>
        </form>

        {loading && <p style={{ textAlign: 'center', marginTop: '25px', fontWeight: 600 }}>Loading buses...</p>}
        {error && <p style={{ textAlign: 'center', color: '#dc2626', marginTop: '25px', fontWeight: 600 }}>{error}</p>}

        {!loading && !error && (
          <>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, margin: '1.5rem 0 1rem', color: '#111827' }}>
              {hasSearched ? "Search Results" : "Today & tomorrow's journeys"}
            </h2>

            {buses.length === 0 && (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', background: '#fff', borderRadius: '14px', border: '1px solid #e5e7eb', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🚌🔍</div>
                <p style={{ fontSize: '1.05rem', fontWeight: 700, color: '#1e293b', marginBottom: '0.5rem' }}>
                  {hasSearched ? "No scheduled buses found for your search" : "No journeys scheduled for today or tomorrow yet"}
                </p>
                <p style={{ color: '#64748b', fontSize: '0.9rem', maxWidth: '460px', margin: '0 auto' }}>
                  {hasSearched
                    ? "No upcoming buses matched your pickup/destination or date. Try searching for a different city or clearing your filters."
                    : "Use the search bar above to look for scheduled buses on future dates or places."}
                </p>
              </div>
            )}

            <div className="bus-results-list">
              {buses.map((bus) => {
                const formattedDate = bus.journeyDate
                  ? new Date(bus.journeyDate).toLocaleDateString(undefined, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })
                  : '';

                const { minFare } = calculateBusFareEstimate(bus.stops);

                return (
                  <div
                    key={bus._id}
                    className="bus-result-card"
                    onClick={() => navigate(`/customer/bus/${bus._id}`)}
                  >
                    <div className="bus-result-header">
                      <span className="bus-number">
                        🚌 {bus.busNumber} {formattedDate && <span style={{ fontSize: '0.85rem', color: '#6b7280', fontWeight: 500 }}>({formattedDate})</span>}
                      </span>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                        {bus.status === 'in_progress' && (
                          <span style={{ background: '#dbeafe', color: '#1e40af', border: '1px solid #93c5fd', fontSize: '0.75rem', fontWeight: 800, padding: '3px 10px', borderRadius: '12px' }}>
                            🚌 En Route
                          </span>
                        )}
                        {bus.isFull && (
                          <span style={{ background: '#fee2e2', color: '#dc2626', fontSize: '0.75rem', fontWeight: 800, padding: '3px 10px', borderRadius: '12px' }}>
                            FULL
                          </span>
                        )}
                        <span className="bus-capacity-badge">Capacity: {bus.parcelCapacityKg} kg</span>
                      </div>
                    </div>

                    <div className="bus-stops-timeline">
                      {bus.stops?.map((stop, idx) => (
                        <span key={stop._id || idx} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <span className="bus-stop-tag">
                            {stop.placeName} ({stop.time})
                          </span>
                          {idx < bus.stops.length - 1 && <span className="bus-stop-arrow">→</span>}
                        </span>
                      ))}
                    </div>

                    {/* Fare Estimate Preview Badge (Phase 6) */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginTop: '12px',
                        paddingTop: '10px',
                        borderTop: '1px solid #f1f5f9',
                      }}
                    >
                      <div style={{ fontSize: '0.85rem', color: '#334155' }}>
                        💳 <strong>Fares from ₹{minFare}</strong> <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>(final fare depends on selected stops)</span>
                      </div>
                      <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#ea580c' }}>
                        Book Parcel →
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}