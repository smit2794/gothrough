import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import OperatorHeader from './OperatorHeader';
import { getBusStatusStyle } from '../../utils/statusStyles';
import { useAuth } from '../../context/AuthContext';
import './MyBuses.css';

function MyBuses() {
  const navigate = useNavigate();
  const { user } = useAuth();


  const [groups, setGroups] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filterBusNumber, setFilterBusNumber] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterPlace, setFilterPlace] = useState('');

  const [expandedMap, setExpandedMap] = useState({});
  const [selectedDriverMap, setSelectedDriverMap] = useState({});
  const [assigningMap, setAssigningMap] = useState({});
  const [feedbackMap, setFeedbackMap] = useState({});

  const [editingBus, setEditingBus] = useState(null);
  const [editStops, setEditStops] = useState([]);
  const [editCapacity, setEditCapacity] = useState(100);
  const [editingLoading, setEditingLoading] = useState(false);

  /* ─── handlers (unchanged) ────────────────────────────────── */
  const handleOpenEdit = (bus) => {
    setEditingBus(bus);
    setEditStops(bus.stops || []);
    setEditCapacity(bus.parcelCapacityKg || 100);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingBus) return;
    setEditingLoading(true);
    try {
      const res = await api.patch(`/bus/${editingBus._id}/edit`, {
        stops: editStops,
        parcelCapacityKg: editCapacity,
      });
      setGroups((prev) =>
        prev.map((g) => ({
          ...g,
          journeys: g.journeys.map((b) =>
            b._id === editingBus._id
              ? { ...b, stops: res.data.bus.stops, parcelCapacityKg: res.data.bus.parcelCapacityKg }
              : b
          ),
        }))
      );
      alert('Scheduled bus journey updated successfully!');
      setEditingBus(null);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update bus journey');
    } finally {
      setEditingLoading(false);
    }
  };

  const fetchGroupedData = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (filterBusNumber) params.busNumber = filterBusNumber.trim();
      if (filterDate) params.date = filterDate;
      if (filterPlace) params.place = filterPlace.trim();

      const [groupRes, driverRes] = await Promise.all([
        api.get('/bus/grouped', { params }),
        api.get('/user/drivers'),
      ]);

      const fetchedGroups = groupRes.data.groups || [];
      const fetchedDrivers = driverRes.data.drivers || [];
      setGroups(fetchedGroups);
      setDrivers(fetchedDrivers);

      const initialMap = {};
      fetchedGroups.forEach((g) => {
        g.journeys?.forEach((b) => {
          if (b.driver?._id) initialMap[b._id] = b.driver._id;
        });
      });
      setSelectedDriverMap(initialMap);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load buses');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchGroupedData(); }, [filterBusNumber, filterDate, filterPlace]);

  const toggleExpand = (busNumber) =>
    setExpandedMap((prev) => ({ ...prev, [busNumber]: !prev[busNumber] }));

  const handleDriverSelectChange = (busId, driverId) =>
    setSelectedDriverMap((prev) => ({ ...prev, [busId]: driverId }));

  const handleAssignDriver = async (busId) => {
    const driverId = selectedDriverMap[busId] || null;
    setAssigningMap((prev) => ({ ...prev, [busId]: true }));
    setFeedbackMap((prev) => ({ ...prev, [busId]: null }));
    try {
      const res = await api.patch(`/bus/${busId}/assign-driver`, { driverId });
      setGroups((prev) =>
        prev.map((g) => ({
          ...g,
          journeys: g.journeys.map((b) =>
            b._id === busId ? { ...b, driver: res.data.bus.driver } : b
          ),
        }))
      );
      setFeedbackMap((prev) => ({ ...prev, [busId]: { type: 'success', message: '✅ Driver assigned!' } }));
    } catch (err) {
      setFeedbackMap((prev) => ({
        ...prev,
        [busId]: { type: 'error', message: err.response?.data?.message || 'Failed to assign driver.' },
      }));
    } finally {
      setAssigningMap((prev) => ({ ...prev, [busId]: false }));
    }
  };

  const handleCancelBus = async (busId) => {
    if (!window.confirm('Cancel this journey? All active bookings will be cancelled and marked for refund.')) return;
    try {
      const res = await api.patch(`/bus/${busId}/cancel`);
      setGroups((prev) =>
        prev.map((g) => ({
          ...g,
          journeys: g.journeys.map((b) =>
            b._id === busId ? { ...b, cancelledByOperator: true } : b
          ),
        }))
      );
      alert(`Journey cancelled. ${res.data.affectedBookingsCount || 0} booking(s) cancelled.`);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel bus');
    }
  };

  const handleClearFilters = () => {
    setFilterBusNumber('');
    setFilterDate('');
    setFilterPlace('');
  };

  /* ─── helpers ─────────────────────────────────────────────── */
  const todayStr = new Date().toISOString().split('T')[0];

  const fmtDate = (d) =>
    d ? new Date(d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A';

  const classifyJourney = (bus) => {
    if (bus.cancelledByOperator || bus.status === 'completed') return 'past';
    const ds = bus.journeyDate ? new Date(bus.journeyDate).toISOString().split('T')[0] : '';
    if (ds === todayStr) return 'today';
    if (ds > todayStr) return 'upcoming';
    return 'past';
  };

  /* ─── sub-components ──────────────────────────────────────── */
  const JourneyCard = ({ bus }) => {
    const isCancelled = bus.cancelledByOperator === true;
    const st = getBusStatusStyle(bus.status, isCancelled);
    const feedback = feedbackMap[bus._id];
    const isAssigning = assigningMap[bus._id];

    return (
      <div className={`jcard${isCancelled ? ' jcard--cancelled' : ''}`}>
        {/* ── top row: date + status + actions ── */}
        <div className="jcard__top">
          <div className="jcard__meta">
            <span className="jcard__date">📅 {fmtDate(bus.journeyDate)}</span>
            <span className="jcard__badge" style={{ background: st.bg, color: st.color, borderColor: st.border }}>
              {st.icon} {st.label}
            </span>
            {bus.operator?.name && (user?.parentOperator || (bus.operator._id && bus.operator._id.toString() !== user?._id?.toString())) && (
              <span
                style={{
                  background: '#fef3c7',
                  color: '#92400e',
                  border: '1px solid #fcd34d',
                  borderRadius: '20px',
                  padding: '3px 10px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                }}
              >
                🏢 Added by: {bus.operator._id?.toString() === user?._id?.toString() ? 'You' : bus.operator.name}
              </span>
            )}
            {bus.status === 'completed' && !isCancelled && (
              <span
                style={{
                  background: bus.driverConfirmedArrival ? '#dcfce7' : '#f1f5f9',
                  color: bus.driverConfirmedArrival ? '#166534' : '#475569',
                  border: `1px solid ${bus.driverConfirmedArrival ? '#86efac' : '#cbd5e1'}`,
                  borderRadius: '20px',
                  padding: '3px 10px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                }}
              >
                {bus.driverConfirmedArrival
                  ? `✅ Driver-confirmed arrival${bus.arrivalConfirmedAt
                    ? ` at ${new Date(bus.arrivalConfirmedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                    : ''
                  }`
                  : '⏱ Auto-completed'}
              </span>
            )}
          </div>
          <div className="jcard__actions">
            <button
              className="jcard__btn"
              style={{ background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' }}
              onClick={() => navigate(`/operator/bus-bookings/${bus._id}`)}
              title="View Bookings for this journey"
            >
              📋 Bookings
            </button>
            {!isCancelled && bus.status === 'scheduled' && (
              <button className="jcard__btn jcard__btn--amber" onClick={() => handleOpenEdit(bus)} title="Edit Route">
                ✏️ Edit
              </button>
            )}
            {!isCancelled && bus.status !== 'completed' && (
              <button className="jcard__btn jcard__btn--red" onClick={() => handleCancelBus(bus._id)} title="Cancel">
                🚫 Cancel
              </button>
            )}
            {bus.status === 'completed' && (
              <button
                className="jcard__btn jcard__btn--blue"
                onClick={() => navigate('/operator/register-bus', { state: { prefill: { busNumber: bus.busNumber, stops: bus.stops, parcelCapacityKg: bus.parcelCapacityKg } } })}
                title="Re-register"
              >
                🔄 Re-use
              </button>
            )}
          </div>
        </div>

        {/* ── driver info row ── */}
        <div className="jcard__driver-row">
          {bus.driver ? (
            <span className="jcard__driver-tag jcard__driver-tag--assigned">
              👨‍✈️ {bus.driver.name}{bus.driver.mobile ? ` · ${bus.driver.mobile}` : ''}
            </span>
          ) : (
            <span className="jcard__driver-tag jcard__driver-tag--none">⚠️ No driver assigned</span>
          )}
          <span className="jcard__capacity">📦 {bus.parcelCapacityKg} kg</span>
        </div>

        {/* ── stops ── */}
        <div className="jcard__stops">
          {bus.stops?.map((stop, i) => (
            <span key={stop._id || i} className="jcard__stop-chip">
              {stop.placeName}
              <em>{stop.time}</em>
            </span>
          ))}
        </div>

        {/* ── assign driver ── */}
        {!isCancelled && (
          <div className="jcard__assign">
            <select
              className="jcard__select"
              value={selectedDriverMap[bus._id] || ''}
              onChange={(e) => handleDriverSelectChange(bus._id, e.target.value)}
            >
              <option value="">— Assign driver —</option>
              {drivers.map((d) => (
                <option key={d._id} value={d._id}>{d.name} ({d.mobile})</option>
              ))}
            </select>
            <button
              className="jcard__save-btn"
              onClick={() => handleAssignDriver(bus._id)}
              disabled={isAssigning}
            >
              {isAssigning ? 'Saving…' : 'Save'}
            </button>
          </div>
        )}

        {feedback && (
          <p className={`jcard__feedback jcard__feedback--${feedback.type}`}>{feedback.message}</p>
        )}
      </div>
    );
  };

  const SectionBlock = ({ label, emoji, variant, buses }) => {
    if (!buses.length) return null;
    return (
      <div className={`section-block section-block--${variant}`}>
        <div className="section-block__chip">
          <span>{emoji}</span> {label} <span className="section-block__count">{buses.length}</span>
        </div>
        <div className="section-block__list">
          {buses.map((bus) => <JourneyCard key={bus._id} bus={bus} />)}
        </div>
      </div>
    );
  };

  const SkeletonCard = () => (
    <div className="skel-card">
      <div className="skel-line skel-line--title" />
      <div className="skel-line skel-line--med" />
      <div className="skel-line skel-line--short" />
    </div>
  );

  /* ─── main render ─────────────────────────────────────────── */
  return (
    <div className="mb-page">
      <OperatorHeader />

      <main className="mb-main">
        {/* Page header */}
        <div className="mb-page-header">
          <div>
            <h1 className="mb-title">My Registered Buses</h1>
            <p className="mb-subtitle">Grouped by bus number — tap a card to view journeys</p>
          </div>
          <button className="mb-cta" onClick={() => navigate('/operator/register-bus')}>
            + Register Bus
          </button>
        </div>

        {/* Filter bar */}
        <div className="mb-filter">
          <div className="mb-filter__row">
            <div className="mb-filter__field">
              <label className="mb-filter__label">Bus Number</label>
              <input className="mb-filter__input" type="text" placeholder="GJ-01-AB-1234"
                value={filterBusNumber} onChange={(e) => setFilterBusNumber(e.target.value)} />
            </div>
            <div className="mb-filter__field">
              <label className="mb-filter__label">Journey Date</label>
              <input className="mb-filter__input" type="date"
                value={filterDate} onChange={(e) => setFilterDate(e.target.value)} />
            </div>
            <div className="mb-filter__field">
              <label className="mb-filter__label">Stop / City</label>
              <input className="mb-filter__input" type="text" placeholder="Surat, Anand…"
                value={filterPlace} onChange={(e) => setFilterPlace(e.target.value)} />
            </div>
            {(filterBusNumber || filterDate || filterPlace) && (
              <div className="mb-filter__field mb-filter__field--clear">
                <button className="mb-filter__clear" onClick={handleClearFilters}>✕ Clear</button>
              </div>
            )}
          </div>
        </div>

        {/* Error */}
        {error && <div className="mb-error">⚠️ {error}</div>}

        {/* Skeleton */}
        {loading && <>{[1, 2, 3].map(i => <SkeletonCard key={i} />)}</>}

        {/* Empty */}
        {!loading && !error && groups.length === 0 && (
          <div className="mb-empty">
            <span className="mb-empty__icon">🚌</span>
            <h2 className="mb-empty__title">
              {filterBusNumber || filterDate || filterPlace
                ? 'No buses match your filters'
                : 'No buses registered yet'}
            </h2>
            <p className="mb-empty__text">
              {filterBusNumber || filterDate || filterPlace
                ? 'Try adjusting or clearing your filters.'
                : 'Register your first bus to start accepting parcel deliveries.'}
            </p>
            {!filterBusNumber && !filterDate && !filterPlace && (
              <button className="mb-cta mb-cta--center" onClick={() => navigate('/operator/register-bus')}>
                + Register First Bus
              </button>
            )}
          </div>
        )}

        {/* Group Cards */}
        {!loading && groups.map((group) => {
          const journeys = group.journeys || [];
          const isExpanded = expandedMap[group.busNumber];
          const preview = journeys[0]?.stops?.map(s => s.placeName).join(' → ') || '—';

          let activeC = 0, upcomingC = 0, completedC = 0, cancelledC = 0;
          const todayList = [], upcomingList = [], pastList = [];

          journeys.forEach((bus) => {
            const cat = classifyJourney(bus);
            if (bus.cancelledByOperator) { cancelledC++; pastList.push(bus); }
            else if (bus.status === 'completed') { completedC++; pastList.push(bus); }
            else if (cat === 'today') { activeC++; todayList.push(bus); }
            else if (cat === 'upcoming') { upcomingC++; upcomingList.push(bus); }
            else { completedC++; pastList.push(bus); }
          });

          upcomingList.sort((a, b) => new Date(a.journeyDate) - new Date(b.journeyDate));
          pastList.sort((a, b) => new Date(b.journeyDate) - new Date(a.journeyDate));

          return (
            <div key={group.busNumber} className={`gcard${isExpanded ? ' gcard--open' : ''}`}>
              {/* Group header */}
              <div className="gcard__header" onClick={() => toggleExpand(group.busNumber)} role="button" tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && toggleExpand(group.busNumber)}>
                <div className="gcard__left">
                  <div className="gcard__bus-icon">🚌</div>
                  <div className="gcard__info">
                    <h2 className="gcard__number">{group.busNumber}</h2>
                    <p className="gcard__route">{preview}</p>
                  </div>
                </div>

                <div className="gcard__right">
                  <div className="gcard__pills">
                    {activeC > 0 && <span className="gpill gpill--green">{activeC} Active</span>}
                    {upcomingC > 0 && <span className="gpill gpill--blue">{upcomingC} Upcoming</span>}
                    {completedC > 0 && <span className="gpill gpill--grey">{completedC} Done</span>}
                    {cancelledC > 0 && <span className="gpill gpill--red">{cancelledC} Cancelled</span>}
                  </div>
                  <div className="gcard__header-btns" onClick={(e) => e.stopPropagation()}>
                    <button
                      className="gcard__view-btn"
                      onClick={() => navigate(`/operator/bus-number/${group.busNumber}/bookings`)}
                    >
                      📦 Bookings
                    </button>
                    <span className="gcard__chevron">{isExpanded ? '▲' : '▼'}</span>
                  </div>
                </div>
              </div>

              {/* Expanded journeys */}
              {isExpanded && (
                <div className="gcard__body">
                  <SectionBlock label="Today's Journeys" emoji="📍" variant="today" buses={todayList} />
                  <SectionBlock label="Upcoming Journeys" emoji="📅" variant="upcoming" buses={upcomingList} />
                  <SectionBlock label="Completed & Past" emoji="🏁" variant="past" buses={pastList} />
                  {todayList.length === 0 && upcomingList.length === 0 && pastList.length === 0 && (
                    <p className="gcard__no-journeys">No journey records found.</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </main>

      {/* Edit Modal */}
      {editingBus && (
        <div className="modal-overlay" onClick={() => setEditingBus(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">✏️ Edit Journey — {editingBus.busNumber}</h2>
              <button className="modal-close" onClick={() => setEditingBus(null)}>✕</button>
            </div>

            <form onSubmit={handleSaveEdit} className="modal-form">
              <div className="modal-field">
                <label className="modal-label">Parcel Capacity (kg)</label>
                <input type="number" min="1" required value={editCapacity}
                  onChange={(e) => setEditCapacity(e.target.value)} className="modal-input" />
              </div>

              <div className="modal-field">
                <label className="modal-label">Route Stops</label>
                {editStops.map((stop, idx) => (
                  <div key={idx} className="stop-row">
                    <input type="text" placeholder="Place" value={stop.placeName} required
                      onChange={(e) => { const u = [...editStops]; u[idx].placeName = e.target.value; setEditStops(u); }}
                      className="stop-input" />
                    <input type="text" placeholder="Time" value={stop.time} required
                      onChange={(e) => { const u = [...editStops]; u[idx].time = e.target.value; setEditStops(u); }}
                      className="stop-input stop-input--sm" />
                    <input type="number" placeholder="km" value={stop.distanceFromStartKm} required
                      onChange={(e) => { const u = [...editStops]; u[idx].distanceFromStartKm = Number(e.target.value); setEditStops(u); }}
                      className="stop-input stop-input--xs" />
                    {editStops.length > 2 && (
                      <button type="button" className="stop-remove"
                        onClick={() => setEditStops(editStops.filter((_, i) => i !== idx))}>✕</button>
                    )}
                  </div>
                ))}
                <button type="button" className="stop-add"
                  onClick={() => setEditStops([...editStops, { placeName: '', time: '', distanceFromStartKm: 0 }])}>
                  + Add Stop
                </button>
              </div>

              <div className="modal-footer">
                <button type="button" className="modal-btn modal-btn--cancel" onClick={() => setEditingBus(null)}>Cancel</button>
                <button type="submit" className="modal-btn modal-btn--save" disabled={editingLoading}>
                  {editingLoading ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default MyBuses;