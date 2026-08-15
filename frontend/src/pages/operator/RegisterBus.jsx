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
        }))
      : [
          { placeName: '', time: '', distanceFromStartKm: 0 },
          { placeName: '', time: '', distanceFromStartKm: '' },
        ]
  );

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
    setStops([...stops, { placeName: '', time: '', distanceFromStartKm: '' }]);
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

    setLoading(true);

    try {
      const formattedStops = stops.map((s, idx) => ({
        placeName: s.placeName,
        time: s.time,
        distanceFromStartKm: idx === 0 ? 0 : Number(s.distanceFromStartKm),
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