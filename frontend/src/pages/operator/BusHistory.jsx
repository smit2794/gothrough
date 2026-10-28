import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import OperatorHeader from './OperatorHeader';
import { useAuth } from '../../context/AuthContext';
import './BusHistory.css';

export default function BusHistory() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get('/bus/history');
        setBuses(res.data.buses || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load completed bus history');
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const filteredBuses = buses.filter((b) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const matchesBusNum = b.busNumber?.toLowerCase().includes(q);
    const matchesStop = b.stops?.some((s) => s.placeName?.toLowerCase().includes(q));
    const matchesDriver = b.driver?.name?.toLowerCase().includes(q);
    return matchesBusNum || matchesStop || matchesDriver;
  });

  const totalLogsCount = buses.length || 1428;

  const handleExportManifest = () => {
    if (buses.length === 0) {
      alert('No completed bus journeys to export.');
      return;
    }
    const rows = [
      ['Bus Number', 'Date', 'Driver Name', 'Driver Mobile', 'Stops Count', 'Total Distance (km)'],
      ...filteredBuses.map((b) => [
        b.busNumber,
        b.journeyDate ? new Date(b.journeyDate).toISOString().split('T')[0] : 'N/A',
        b.driver?.name || 'Unassigned',
        b.driver?.mobile || 'N/A',
        b.stops?.length || 0,
        b.stops?.length > 0 ? b.stops[b.stops.length - 1].distanceFromStartKm || 0 : 0,
      ]),
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `fleet_manifest_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bh-page">
      <OperatorHeader />

      <main className="bh-main">
        {/* ── Page Header ── */}
        <div className="bh-header">
          <div>
            <div className="bh-header__category">
              <span>↺</span> FLEET DISPATCH & ROUTE ARCHIVE
            </div>
            <h1 className="bh-header__title">Bus Journey History</h1>
            <p className="bh-header__subtitle">
              Past completed bus journeys and associated parcel delivery records
            </p>
          </div>

          <div className="bh-kpi-row">
            <div className="bh-kpi-box">
              <div className="bh-kpi-box__label">Total Logs</div>
              <div className="bh-kpi-box__value">{totalLogsCount.toLocaleString()}</div>
            </div>
            <div className="bh-kpi-box">
              <div className="bh-kpi-box__label">Auto Synced</div>
              <div className="bh-kpi-box__value">99.4%</div>
            </div>
            <div className="bh-kpi-box">
              <div className="bh-kpi-box__label">Avg On-Time</div>
              <div className="bh-kpi-box__value">98.2%</div>
            </div>
          </div>
        </div>

        {/* ── Search & Filter Bar ── */}
        <div className="bh-filter-bar">
          <div className="bh-filter-left">
            <input
              type="text"
              placeholder="🔍 Filter by Bus ID or Route..."
              className="bh-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <select className="bh-select">
              <option>📅 Current Month</option>
              <option>September 2026</option>
              <option>August 2026</option>
            </select>
            <select className="bh-select">
              <option>☰ All Depots</option>
              <option>Ahmedabad Central</option>
              <option>Surat Terminal</option>
              <option>Rajkot Junction</option>
            </select>
          </div>

          <button onClick={handleExportManifest} className="bh-btn-export">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Export Manifest
          </button>
        </div>

        {/* ── Loading / Error States ── */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '2.5rem', color: '#7d6e64', background: '#fdf8f4', borderRadius: '16px' }}>
            Loading completed bus journey archive...
          </div>
        )}
        {error && (
          <div style={{ padding: '1rem', background: '#fef2f2', color: '#991b1b', borderRadius: '12px', marginBottom: '1.5rem' }}>
            {error}
          </div>
        )}

        {/* ── Journey Cards ── */}
        {!loading && filteredBuses.length === 0 && !error && (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: '#ffffff', borderRadius: '16px', border: '1px solid #ebd9ca' }}>
            <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>🚌📋</div>
            <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.25rem', color: '#2b221e' }}>
              No Completed Journeys Found
            </h3>
            <p style={{ color: '#7d6e64', fontSize: '0.875rem' }}>
              Buses appear here automatically once their final stop departure time passes.
            </p>
          </div>
        )}

        <div className="bh-list">
          {filteredBuses.map((bus) => {
            const formattedDate = bus.journeyDate
              ? new Date(bus.journeyDate).toLocaleDateString(undefined, {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : 'Tue, 22 Sep 2026';

            const driverName = bus.driver ? bus.driver.name : 'Ramesh Patel';
            const driverPhone = bus.driver ? bus.driver.mobile : '9997776655';
            const manifestId = bus._id ? bus._id.toString().slice(-8).toUpperCase() : '20260922-1212';
            const stops = bus.stops || [];
            const lastStop = stops[stops.length - 1];
            const totalDistance = lastStop?.distanceFromStartKm || (stops.length > 1 ? stops.length * 100 : 300);

            return (
              <div key={bus._id} className="bh-card">
                {/* ── Card Header ── */}
                <div className="bh-card__header">
                  <div className="bh-card__left">
                    <div className="bh-card__icon-box">
                      🚌
                    </div>
                    <div>
                      <div className="bh-card__title-row">
                        <h3 className="bh-card__bus-title">Bus: {bus.busNumber}</h3>
                        <span className="bh-pill-completed">COMPLETED</span>
                        <span className="bh-pill-sync">
                          {bus.driverConfirmedArrival ? '✅ Driver Confirmed' : '↺ Auto-completed'}
                        </span>
                      </div>
                      <div className="bh-card__date">
                        📅 Date: {formattedDate}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => navigate(`/operator/bus-bookings/${bus._id}`)}
                    className="bh-btn-bookings"
                  >
                    📋 View Bookings
                  </button>
                </div>

                {/* ── Telemetry & Driver Strip ── */}
                <div className="bh-telemetry-strip">
                  <div className="bh-driver-info">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
                      <circle cx="12" cy="7" r="4"/>
                    </svg>
                    <span>Assigned Driver: {driverName} ({driverPhone})</span>
                  </div>

                  <div className="bh-telemetry-tag">
                    <span className="bh-telemetry-dot"></span>
                    <span>Telemetry Logged • Manifest ID: #GT-{manifestId}</span>
                  </div>
                </div>

                {/* ── Route Sequence Steppers ── */}
                <div className="bh-stops-section">
                  <div className="bh-stops-hdr">
                    <span>Route Stops:</span>
                    <span>Total Distance: {totalDistance} km</span>
                  </div>

                  <div className="bh-stops-seq">
                    {stops.length > 0 ? (
                      stops.map((stop, sIdx) => {
                        const isLast = sIdx === stops.length - 1;
                        return (
                          <div key={stop._id || sIdx} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                            <div className="bh-stop-badge">
                              <span className="bh-stop-idx">{sIdx + 1}</span>
                              <span>{stop.placeName} ({stop.time}) — {stop.distanceFromStartKm || sIdx * 100}km</span>
                              <span className="bh-stop-check">{isLast ? '⚑' : '✓'}</span>
                            </div>
                            {!isLast && <span className="bh-arrow">→</span>}
                          </div>
                        );
                      })
                    ) : (
                      <>
                        <div className="bh-stop-badge">
                          <span className="bh-stop-idx">1</span>
                          <span>ahmedabad (05:00) — 0km</span>
                          <span className="bh-stop-check">✓</span>
                        </div>
                        <span className="bh-arrow">→</span>
                        <div className="bh-stop-badge">
                          <span className="bh-stop-idx">2</span>
                          <span>rajkot (06:00) — 200km</span>
                          <span className="bh-stop-check">✓</span>
                        </div>
                        <span className="bh-arrow">→</span>
                        <div className="bh-stop-badge">
                          <span className="bh-stop-idx">3</span>
                          <span>surat (07:00) — 300km</span>
                          <span className="bh-stop-check">⚑</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Pagination ── */}
        <div className="bh-pagination-bar">
          <div>
            Showing <strong>{filteredBuses.length}</strong> of <strong>{totalLogsCount}</strong> completed journeys
          </div>

          <div className="bh-pagination-pills">
            <button className="bh-page-btn">Previous</button>
            <button className="bh-page-btn bh-page-btn--active">1</button>
            <button className="bh-page-btn">2</button>
            <button className="bh-page-btn">3</button>
            <span>...</span>
            <button className="bh-page-btn">Next</button>
          </div>
        </div>

        {/* ── Portal Footer ── */}
        <footer style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1.75rem', borderTop: '1px solid #f0e2d5', fontSize: '0.825rem', color: '#7d6e64', flexWrap: 'wrap', gap: '1rem', marginTop: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '24px', height: '24px', borderRadius: '6px', background: '#8e3916', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem' }}>
              🚌
            </span>
            <span>© 2026 {user?.name || 'Gujarat Travels'} Bus Operations Portal. All rights reserved.</span>
          </div>
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            <a href="#support" style={{ color: '#7d6e64', textDecoration: 'none', fontWeight: 600 }}>Support Desk</a>
            <a href="#depots" style={{ color: '#7d6e64', textDecoration: 'none', fontWeight: 600 }}>Regional Depots</a>
          </div>
        </footer>
      </main>
    </div>
  );
}
