import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../../api/axios';
import OperatorHeader from './OperatorHeader';

function RegisterBus() {
  const navigate = useNavigate();
  const location = useLocation();

  const prefill = location.state?.prefill;

  const [busNumber, setBusNumber] = useState(prefill?.busNumber || '');
  const [busNumberError, setBusNumberError] = useState('');
  const [journeyDate, setJourneyDate] = useState(prefill ? '' : new Date().toISOString().split('T')[0]);
  const [parcelCapacityKg, setParcelCapacityKg] = useState(prefill?.parcelCapacityKg || '');
  const [stops, setStops] = useState(
    prefill?.stops?.length
      ? prefill.stops.map((s) => ({
          placeName: s.placeName || '',
          time: s.time || '',
          distanceFromStartKm: s.distanceFromStartKm !== undefined ? s.distanceFromStartKm : 0,
          stopType: s.stopType || 'midroad',
          linkedBranch: s.linkedBranch || (s.branchSnapshot?.branchId) || '',
        }))
      : [
          { placeName: '', time: '', distanceFromStartKm: 0, stopType: 'midroad', linkedBranch: '' },
          { placeName: '', time: '', distanceFromStartKm: '', stopType: 'midroad', linkedBranch: '' },
        ]
  );

  const [branches, setBranches] = useState([]);
  const [loadingBranches, setLoadingBranches] = useState(true);

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const res = await api.get('/user/my-branches');
        const branchList = res.data.companyBranches || res.data.branches || [];
        setBranches(branchList);
      } catch (err) {
        console.error('Failed to load company branches:', err);
      } finally {
        setLoadingBranches(false);
      }
    };
    fetchBranches();
  }, []);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [calcLoadingMap, setCalcLoadingMap] = useState({});
  const [calcNoteMap, setCalcNoteMap] = useState({});

  const handleCalculateDistance = async (idx) => {
    const origin = stops[0]?.placeName?.trim();
    const destination = stops[idx]?.placeName?.trim();

    if (!origin || !destination) {
      alert('Please enter both the origin city (1st stop) and destination city first.');
      return;
    }

    setCalcLoadingMap((prev) => ({ ...prev, [idx]: true }));
    setCalcNoteMap((prev) => ({ ...prev, [idx]: null }));

    try {
      const res = await api.post('/maps/calculate-distance', { origin, destination });
      const { distanceKm } = res.data;
      handleStopChange(idx, 'distanceFromStartKm', distanceKm);
    } catch (err) {
      const msg = err.response?.data?.message || 'Distance calculation failed';
      if (err.response?.data?.notConfigured) {
        setCalcNoteMap((prev) => ({
          ...prev,
          [idx]: 'Map calculation not available — enter manually',
        }));
      } else {
        alert(msg);
      }
    } finally {
      setCalcLoadingMap((prev) => ({ ...prev, [idx]: false }));
    }
  };

  // Auto-formats Indian Vehicle Registration Numbers (XX-XX-XX-XXXX e.g. GJ-01-AB-1234)
  const formatBusNumber = (value) => {
    const clean = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    let part1 = '';
    let part2 = '';
    let part3 = '';
    let part4 = '';

    for (let ch of clean) {
      if (part1.length < 2) {
        if (/[A-Z]/.test(ch)) part1 += ch;
      } else if (part2.length < 2) {
        if (/[0-9]/.test(ch)) part2 += ch;
      } else if (part3.length < 2) {
        if (/[A-Z]/.test(ch)) part3 += ch;
      } else if (part4.length < 4) {
        if (/[0-9]/.test(ch)) part4 += ch;
      }
    }

    let formatted = part1;
    if (part2) formatted += '-' + part2;
    if (part3) formatted += '-' + part3;
    if (part4) formatted += '-' + part4;

    return formatted;
  };

  const handleBusNumberChange = (e) => {
    const formatted = formatBusNumber(e.target.value);
    setBusNumber(formatted);
    if (busNumberError) {
      setBusNumberError('');
    }
  };

  const handleStopChange = (index, field, value) => {
    const updated = [...stops];
    updated[index][field] = value;
    setStops(updated);
  };

  const addStop = () => {
    setStops([...stops, { placeName: '', time: '', distanceFromStartKm: '', stopType: 'midroad', linkedBranch: '' }]);
  };

  const handleBranchSelect = (idx, branchId) => {
    const updated = [...stops];
    updated[idx].linkedBranch = branchId;
    if (branchId) {
      const selected = branches.find((b) => b._id === branchId);
      if (selected && !updated[idx].placeName.trim()) {
        updated[idx].placeName = selected.name;
      }
    }
    setStops(updated);
  };

  const removeStop = (index) => {
    if (stops.length <= 2) return;
    setStops(stops.filter((_, i) => i !== index));
  };

  const moveStopUp = (index) => {
    if (index <= 0) return;
    const updated = [...stops];
    const temp = updated[index];
    updated[index] = updated[index - 1];
    updated[index - 1] = temp;
    setStops(updated);
  };

  const moveStopDown = (index) => {
    if (index >= stops.length - 1) return;
    const updated = [...stops];
    const temp = updated[index];
    updated[index] = updated[index + 1];
    updated[index + 1] = temp;
    setStops(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusNumberError('');

    // Indian Bus Registration Number Regex validation: XX-XX-XX-XXXX
    const busNumberRegex = /^[A-Z]{2}-\d{2}-[A-Z]{2}-\d{4}$/;
    if (!busNumberRegex.test(busNumber)) {
      setBusNumberError('Enter a valid bus number in the format GJ-01-AB-1234');
      return;
    }

    if (!journeyDate) {
      setError('Please select a journey date.');
      return;
    }

    if (stops.length < 2) {
      setError('A bus route requires at least 2 stops.');
      return;
    }

    for (let i = 0; i < stops.length; i++) {
      if (stops[i].stopType === 'branch' && !stops[i].linkedBranch) {
        setError(`Please select a branch hub for Stop ${i + 1} (${stops[i].placeName || 'Unnamed'}), or switch its category to Mid-Road Stop.`);
        return;
      }
    }

    setLoading(true);

    try {
      const formattedStops = stops.map((s, idx) => ({
        placeName: s.placeName.trim(),
        time: s.time,
        distanceFromStartKm: idx === 0 ? 0 : Number(s.distanceFromStartKm),
        stopType: s.stopType || 'midroad',
        linkedBranch: s.stopType === 'branch' ? s.linkedBranch : null,
      }));

      const payload = {
        busNumber,
        journeyDate,
        parcelCapacityKg: Number(parcelCapacityKg),
        stops: formattedStops,
      };

      await api.post('/bus/create', payload);
      alert('Bus registered successfully!');
      navigate('/operator/my-buses');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <OperatorHeader />
      <div style={{ maxWidth: '650px', margin: '40px auto', padding: '0 1rem' }}>
        <h1>Register a New Bus Route</h1>
        <p style={{ color: '#6b7280', marginBottom: '1.5rem' }}>
          Enter bus info, journey date, and route stops with approximate distances from the start point.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.25rem' }}>Bus Number</label>
            <input
              type="text"
              value={busNumber}
              onChange={handleBusNumberChange}
              placeholder="e.g. GJ-01-AB-1234"
              maxLength={13}
              required
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: '6px',
                border: busNumberError ? '1px solid #dc2626' : '1px solid #ccc',
                textTransform: 'uppercase',
                fontWeight: 600,
                letterSpacing: '0.05em',
              }}
            />
            {busNumberError && (
              <p style={{ color: '#dc2626', fontSize: '0.8125rem', marginTop: '0.25rem', fontWeight: 600 }}>
                {busNumberError}
              </p>
            )}
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.25rem' }}>Journey Date</label>
            <input
              type="date"
              value={journeyDate}
              onChange={(e) => setJourneyDate(e.target.value)}
              required
              style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.25rem' }}>Parcel Capacity (kg)</label>
            <input
              type="number"
              value={parcelCapacityKg}
              onChange={(e) => setParcelCapacityKg(e.target.value)}
              placeholder="e.g. 100"
              required
              style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #ccc' }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <label style={{ fontWeight: 700, fontSize: '1.05rem' }}>Route Stops & Distances</label>
              <button
                type="button"
                onClick={addStop}
                style={{ padding: '6px 14px', background: '#e67e22', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}
              >
                + Add Stop
              </button>
            </div>

            <p style={{ fontSize: '0.8125rem', color: '#6b7280', marginBottom: '1rem', fontStyle: 'italic' }}>
              Enter approximate distance from the starting point in kilometers.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {stops.map((stop, idx) => (
                <div
                  key={idx}
                  style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    padding: '1rem',
                    background: '#f9fafb',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 600, fontSize: '0.9rem' }}>
                    <span>Stop {idx + 1} {idx === 0 ? '(Starting Point)' : idx === stops.length - 1 ? '(Final Destination)' : ''}</span>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => moveStopUp(idx)}
                          title="Move stop up"
                          style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '2px 8px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}
                        >
                          ⬆ Up
                        </button>
                      )}
                      {idx < stops.length - 1 && (
                        <button
                          type="button"
                          onClick={() => moveStopDown(idx)}
                          title="Move stop down"
                          style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '2px 8px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}
                        >
                          ⬇ Down
                        </button>
                      )}
                      {stops.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeStop(idx)}
                          style={{ color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.85rem', marginLeft: '4px' }}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Stop Category Selector & Hub Details */}
                  <div style={{ background: '#ffffff', borderRadius: '8px', padding: '10px 12px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                      <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#334155' }}>
                        Stop Category:
                      </span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            handleStopChange(idx, 'stopType', 'midroad');
                            handleStopChange(idx, 'linkedBranch', '');
                          }}
                          style={{
                            padding: '4px 10px',
                            borderRadius: '6px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            border: (stop.stopType || 'midroad') === 'midroad' ? '1px solid #0284c7' : '1px solid #cbd5e1',
                            background: (stop.stopType || 'midroad') === 'midroad' ? '#e0f2fe' : '#ffffff',
                            color: (stop.stopType || 'midroad') === 'midroad' ? '#0369a1' : '#64748b',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          🛣️ Mid-Road Stop
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStopChange(idx, 'stopType', 'branch')}
                          style={{
                            padding: '4px 10px',
                            borderRadius: '6px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            border: stop.stopType === 'branch' ? '1px solid #059669' : '1px solid #cbd5e1',
                            background: stop.stopType === 'branch' ? '#dcfce7' : '#ffffff',
                            color: stop.stopType === 'branch' ? '#15803d' : '#64748b',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          🏢 Branch Stop (Hub)
                        </button>
                      </div>
                    </div>

                    {stop.stopType === 'branch' ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '2px' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                            Linked Company Branch / Shop *
                          </label>
                          <select
                            value={stop.linkedBranch || ''}
                            onChange={(e) => handleBranchSelect(idx, e.target.value)}
                            required
                            style={{
                              width: '100%',
                              padding: '8px 10px',
                              borderRadius: '6px',
                              border: '1px solid #cbd5e1',
                              fontSize: '0.8125rem',
                              background: '#f8fafc',
                              color: '#1e293b',
                              fontWeight: 600,
                            }}
                          >
                            <option value="">-- Select Company Branch Hub --</option>
                            {branches.map((b) => (
                              <option key={b._id} value={b._id}>
                                {b.name} {b.shopAddress ? `• ${b.shopAddress.slice(0, 35)}...` : ''}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Selected Hub Snapshot Preview Card */}
                        {stop.linkedBranch && (() => {
                          const selected = branches.find((b) => b._id === stop.linkedBranch);
                          if (!selected) return null;
                          return (
                            <div style={{
                              background: '#f0fdf4',
                              border: '1px solid #bbf7d0',
                              borderRadius: '6px',
                              padding: '8px 12px',
                              fontSize: '0.78rem',
                              color: '#166534',
                            }}>
                              <div style={{ fontWeight: 700, marginBottom: '3px' }}>
                                🏢 Hub: {selected.name}
                              </div>
                              <div style={{ marginBottom: '2px' }}>
                                <strong>📍 Shop Address:</strong> {selected.shopAddress || <span style={{ fontStyle: 'italic', color: '#9ca3af' }}>No address set yet</span>}
                              </div>
                              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                                <span><strong>👤 Staff Contact:</strong> {selected.contactPersonName || '—'}</span>
                                <span><strong>📞 Mobile:</strong> {selected.mobile || '—'}</span>
                              </div>
                              <div style={{ fontSize: '0.7rem', color: '#15803d', marginTop: '4px', fontStyle: 'italic' }}>
                                ❄️ These details will be frozen into this journey stop snapshot.
                              </div>
                            </div>
                          );
                        })()}

                        {branches.length === 0 && !loadingBranches && (
                          <div style={{ fontSize: '0.75rem', color: '#b45309', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '6px', padding: '6px 10px' }}>
                            ⚠️ No branch accounts found. You can add branch offices in "Manage Branches" or use Mid-Road Stop.
                          </div>
                        )}
                      </div>
                    ) : (
                      <div style={{ fontSize: '0.73rem', color: '#64748b', fontStyle: 'italic' }}>
                        Roadside stop: Driver handles parcel pickup and verifies delivery OTP over phone.
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600 }}>Place Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Ahmedabad"
                        value={stop.placeName}
                        onChange={(e) => handleStopChange(idx, 'placeName', e.target.value)}
                        required
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600 }}>Departure Time</label>
                      <input
                        type="time"
                        value={stop.time}
                        onChange={(e) => handleStopChange(idx, 'time', e.target.value)}
                        required
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                      />
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600 }}>Distance from Start (km)</label>
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => handleCalculateDistance(idx)}
                            disabled={calcLoadingMap[idx]}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#2563eb',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              padding: 0,
                            }}
                          >
                            {calcLoadingMap[idx] ? 'Calculating...' : '🗺️ Calculate'}
                          </button>
                        )}
                      </div>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={idx === 0 ? 0 : stop.distanceFromStartKm}
                        onChange={(e) => handleStopChange(idx, 'distanceFromStartKm', e.target.value)}
                        disabled={idx === 0}
                        required
                        style={{
                          width: '100%',
                          padding: '8px',
                          borderRadius: '4px',
                          border: '1px solid #ccc',
                          background: idx === 0 ? '#e5e7eb' : '#fff'
                        }}
                      />
                      {calcNoteMap[idx] && (
                        <p style={{ fontSize: '0.725rem', color: '#6b7280', margin: '4px 0 0', fontStyle: 'italic' }}>
                          ℹ️ {calcNoteMap[idx]}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {error && <p style={{ color: 'red', fontWeight: 600 }}>{error}</p>}

          <button
            type="submit"
            disabled={loading}
            style={{
              padding: '12px',
              fontSize: '1rem',
              fontWeight: 700,
              color: '#fff',
              background: 'linear-gradient(135deg, #e67e22, #d35400)',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              marginTop: '1rem'
            }}
          >
            {loading ? 'Registering Bus...' : 'Register Bus'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default RegisterBus;