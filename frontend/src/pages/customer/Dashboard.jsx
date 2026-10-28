import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import CustomerHeader from './CustomerHeader';
import heroImg from '../../assets/customer_hero_highway.jpg';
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

  // Live Debounced Search Effect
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
    <div className="c-dash-wrap">
      <CustomerHeader />

      <main className="c-dash-inner">
        {/* ── 1. Active Parcel Bookings Quick Banner ── */}
        <div className="c-tracker-banner">
          <div className="c-tracker-banner__left">
            <span className="c-tracker-banner__icon">📦</span>
            <div>
              <h2 className="c-tracker-banner__title">Have active parcel bookings?</h2>
              <p className="c-tracker-banner__sub">
                Track live pickup timers, arrival updates, and OTPs on your bookings page.
              </p>
            </div>
          </div>
          <Link to="/customer/my-bookings" className="c-tracker-banner__btn">
            Track My Bookings -&gt;
          </Link>
        </div>

        {/* ── 2. Panoramic Scenic Hero Banner ── */}
        <div className="c-hero-banner">
          <img src={heroImg} alt="Express Highway Network" className="c-hero-banner__img" />
          <div className="c-hero-banner__overlay">
            <span className="c-hero-banner__chip">Express Highway Network</span>
            <h1 className="c-hero-banner__title">Welcome, {user?.name || 'cus'}! 👋</h1>
            <p className="c-hero-banner__sub">
              Search bus routes and book parcel delivery instantly across cities
            </p>
          </div>
        </div>

        {/* ── 3. Redesigned Floating Search Card ── */}
        <div className="c-search-card-wrap">
          <form onSubmit={handleSearch} className="c-search-form" ref={searchBoxRef}>
            {/* FROM Field */}
            <div className="c-search-box">
              <span className="c-search-label">FROM</span>
              <div className="c-search-input-row">
                <span className="c-search-icon">📍</span>
                <input
                  type="text"
                  className="c-search-input"
                  placeholder="Enter pickup city/stop"
                  value={fromLocation}
                  onChange={(e) => {
                    setFromLocation(e.target.value);
                    setShowFromSuggestions(true);
                  }}
                  onFocus={() => setShowFromSuggestions(true)}
                  autoComplete="off"
                />
              </div>

              {/* From Autocomplete Dropdown */}
              {showFromSuggestions && fromSuggestions.length > 0 && (
                <div className="c-suggestions-dropdown">
                  {fromSuggestions.map((place) => (
                    <div
                      key={place}
                      onClick={() => {
                        setFromLocation(place);
                        setShowFromSuggestions(false);
                      }}
                      className="c-suggestion-item"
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
              className="c-search-swap-btn"
              onClick={handleSwap}
              title="Swap From and To locations"
            >
              ⇄
            </button>

            {/* TO Field */}
            <div className="c-search-box">
              <span className="c-search-label">TO</span>
              <div className="c-search-input-row">
                <span className="c-search-icon">📍</span>
                <input
                  type="text"
                  className="c-search-input"
                  placeholder="Enter destination city/stop"
                  value={toLocation}
                  onChange={(e) => {
                    setToLocation(e.target.value);
                    setShowToSuggestions(true);
                  }}
                  onFocus={() => setShowToSuggestions(true)}
                  autoComplete="off"
                />
              </div>

              {/* To Autocomplete Dropdown */}
              {showToSuggestions && toSuggestions.length > 0 && (
                <div className="c-suggestions-dropdown">
                  {toSuggestions.map((place) => (
                    <div
                      key={place}
                      onClick={() => {
                        setToLocation(place);
                        setShowToSuggestions(false);
                      }}
                      className="c-suggestion-item"
                      onMouseDown={(e) => e.preventDefault()}
                    >
                      🏁 {place}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* DATE OF JOURNEY Field */}
            <div className="c-search-box c-search-box--date">
              <span className="c-search-label">DATE OF JOURNEY</span>
              <div className="c-search-input-row">
                <span className="c-search-icon">📅</span>
                <input
                  type="date"
                  className="c-search-input"
                  value={journeyDate}
                  onChange={(e) => setJourneyDate(e.target.value)}
                />
              </div>
            </div>

            {/* Submit Button */}
            <button type="submit" className="c-search-submit-btn">
              Search Buses
            </button>
          </form>
        </div>

        {/* ── 4. Journeys List / Search Results ── */}
        {loading && (
          <p style={{ textAlign: 'center', margin: '30px 0', fontWeight: 600, color: '#64748b' }}>
            Loading available buses...
          </p>
        )}

        {error && (
          <p style={{ textAlign: 'center', color: '#dc2626', margin: '30px 0', fontWeight: 600 }}>
            {error}
          </p>
        )}

        {!loading && !error && (
          <>
            <div className="c-section-hdr">
              <h2 className="c-section-title">
                {hasSearched ? 'Search Results' : "Today & tomorrow's journeys"}
              </h2>
              <span className="c-section-badge">
                {buses.length} {buses.length === 1 ? 'Available Route' : 'Available Routes'}
              </span>
            </div>

            {buses.length === 0 && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '3rem 1.5rem',
                  background: '#ffffff',
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                }}
              >
                <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🚌🔍</div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', marginBottom: '0.4rem' }}>
                  {hasSearched
                    ? 'No scheduled buses found for your search'
                    : 'No journeys scheduled for today or tomorrow yet'}
                </h3>
                <p style={{ color: '#64748b', fontSize: '0.875rem', maxWidth: '460px', margin: '0 auto' }}>
                  {hasSearched
                    ? 'No upcoming buses matched your pickup/destination or date. Try clearing your filters or selecting a different date.'
                    : 'Use the search bar above to look for scheduled buses on future dates or places.'}
                </p>
              </div>
            )}

            <div className="c-bus-card-list">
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
                    className="c-bus-card"
                    onClick={() => navigate(`/customer/bus/${bus._id}`)}
                  >
                    {/* Top line: Bus Number + Capacity badge */}
                    <div className="c-bus-card__top">
                      <div className="c-bus-card__number-wrap">
                        <span className="c-bus-card__icon">🚌</span>
                        <span className="c-bus-card__number">{bus.busNumber}</span>
                        {formattedDate && (
                          <span className="c-bus-card__date">({formattedDate})</span>
                        )}
                      </div>

                      <div className="c-bus-card__badges">
                        {bus.status === 'in_progress' && (
                          <span
                            style={{
                              background: '#dbeafe',
                              color: '#1e40af',
                              border: '1px solid #93c5fd',
                              fontSize: '0.75rem',
                              fontWeight: 800,
                              padding: '3px 10px',
                              borderRadius: '12px',
                            }}
                          >
                            🚌 En Route
                          </span>
                        )}
                        {bus.isFull && (
                          <span
                            style={{
                              background: '#fee2e2',
                              color: '#dc2626',
                              fontSize: '0.75rem',
                              fontWeight: 800,
                              padding: '3px 10px',
                              borderRadius: '12px',
                            }}
                          >
                            FULL
                          </span>
                        )}
                        <span className="c-bus-card__capacity">
                          ⚖️ Capacity: {bus.parcelCapacityKg} kg
                        </span>
                      </div>
                    </div>

                    {/* Middle: Route Stop Sequence Pills */}
                    <div className="c-bus-card__route">
                      {bus.stops?.map((stop, idx) => (
                        <span
                          key={stop._id || idx}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                        >
                          <span className="c-route-pill">
                            {stop.placeName} ({stop.time})
                          </span>
                          {idx < bus.stops.length - 1 && (
                            <span className="c-route-arrow">→</span>
                          )}
                        </span>
                      ))}
                    </div>

                    {/* Bottom: Fare Preview + Book Parcel CTA */}
                    <div className="c-bus-card__footer">
                      <div className="c-bus-card__fare">
                        💳 <span className="c-bus-card__fare-bold">Fares from ₹{minFare}</span>
                        <span className="c-bus-card__fare-sub">
                          (final fare depends on selected stops)
                        </span>
                      </div>
                      <span className="c-bus-card__action-btn">
                        Book Parcel -&gt;
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ── 5. Minimal Page Footer ── */}
        <footer className="c-dash-footer">
          © 2026 Intercity Bus & Parcel Logistics. All rights reserved.
        </footer>
      </main>
    </div>
  );
}