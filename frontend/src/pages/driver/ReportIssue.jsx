import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../../api/axios';
import DriverHeader from './DriverHeader';

export default function ReportIssue() {
  const location = useLocation();
  const preselectedBusId = location.state?.busId || new URLSearchParams(location.search).get('busId');

  const [buses, setBuses] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Form State
  const [selectedBusId, setSelectedBusId] = useState('');
  const [category, setCategory] = useState('breakdown');
  const [description, setDescription] = useState('');
  const [relatedBookingId, setRelatedBookingId] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [busesRes, reportsRes] = await Promise.all([
        api.get('/bus/my-assigned-buses'),
        api.get('/issue/my-reports'),
      ]);

      // Combine current and upcoming assigned bus arrays
      const currentBuses = busesRes.data.current || [];
      const upcomingBuses = busesRes.data.upcoming || [];
      const combinedBuses = [...currentBuses, ...upcomingBuses].filter(
        (b) => !b.cancelledByOperator && b.status !== 'completed'
      );

      setBuses(combinedBuses);
      setReports(reportsRes.data.issues || []);

      if (combinedBuses.length > 0) {
        if (preselectedBusId && combinedBuses.some((b) => b._id === preselectedBusId)) {
          setSelectedBusId(preselectedBusId);
        } else {
          setSelectedBusId(combinedBuses[0]._id);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load issue reporting details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedBusId || !description.trim()) {
      alert('Please select a bus and enter a description');
      return;
    }

    setSubmitting(true);
    setSuccessMessage('');
    setError('');

    try {
      const res = await api.post('/issue/create', {
        busId: selectedBusId,
        category,
        description,
        relatedBookingId: relatedBookingId.trim() || null,
      });

      setSuccessMessage(res.data.message || 'Issue reported successfully!');
      setDescription('');
      setRelatedBookingId('');
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit issue report');
    } finally {
      setSubmitting(false);
    }
  };

  const getCategoryLabel = (cat) => {
    switch (cat) {
      case 'breakdown':
        return '🚍 Bus Mechanical Breakdown';
      case 'customer_no_show':
        return '👤 Customer No-Show at Stop';
      case 'wrong_stop_info':
        return '📍 Incorrect Stop Info / Timing';
      case 'delay':
        return '⏱ Heavy Traffic / Route Delay';
      case 'other':
      default:
        return '⚠️ Other Issue';
    }
  };

  return (
    <div>
      <DriverHeader />

      <div style={{ maxWidth: '850px', margin: '30px auto', padding: '0 1rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#111827', marginBottom: '0.25rem' }}>
          Report Road & Journey Issues ⚠️
        </h1>
        <p style={{ color: '#6b7280', fontSize: '0.9375rem', marginBottom: '1.75rem' }}>
          Flag mechanical breakdowns, delays, or stop issues directly to the bus operator.
        </p>

        {loading && <p style={{ textAlign: 'center', marginTop: '30px' }}>Loading assigned buses and reports...</p>}

        {!loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {/* Form Card */}
            <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e5e7eb', padding: '1.5rem', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#111827', marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
                📝 Submit New Issue Report
              </h2>

              {successMessage && <p style={{ color: '#059669', fontWeight: 600, marginBottom: '1rem' }}>{successMessage}</p>}
              {error && <p style={{ color: '#dc2626', fontWeight: 600, marginBottom: '1rem' }}>{error}</p>}

              {buses.length === 0 ? (
                <p style={{ color: '#6b7280', fontStyle: 'italic' }}>
                  You currently have no assigned buses to report issues for.
                </p>
              ) : (
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                      Select Assigned Bus Journey
                    </label>
                    <select
                      value={selectedBusId}
                      onChange={(e) => setSelectedBusId(e.target.value)}
                      required
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                    >
                      {buses.map((b) => (
                        <option key={b._id} value={b._id}>
                          🚌 Bus {b.busNumber} — Date:{' '}
                          {b.journeyDate ? new Date(b.journeyDate).toLocaleDateString() : 'N/A'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                        Issue Category
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                      >
                        <option value="breakdown">🚍 Bus Breakdown / Mechanical</option>
                        <option value="customer_no_show">👤 Customer No-Show at Stop</option>
                        <option value="wrong_stop_info">📍 Incorrect Stop Info / Timing</option>
                        <option value="delay">⏱ Route Delay / Traffic</option>
                        <option value="other">⚠️ Other</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                        Related Booking ID (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 64b8f... (optional)"
                        value={relatedBookingId}
                        onChange={(e) => setRelatedBookingId(e.target.value)}
                        style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                      Detailed Problem Description
                    </label>
                    <textarea
                      rows="3"
                      placeholder="Describe what happened, current location, estimated delay, etc..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      required
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <button
                      type="submit"
                      disabled={submitting}
                      style={{
                        padding: '8px 20px',
                        background: '#ea580c',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '8px',
                        fontWeight: 700,
                        fontSize: '0.875rem',
                        cursor: 'pointer',
                      }}
                    >
                      {submitting ? 'Submitting...' : 'Submit Issue Report →'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Reported History Card */}
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827', marginBottom: '1rem' }}>
                📋 Your Reported Issues History
              </h2>

              {reports.length === 0 ? (
                <div style={{ background: '#fff', padding: '2rem', borderRadius: '12px', textAlign: 'center', border: '1px solid #e5e7eb' }}>
                  <p style={{ color: '#6b7280', margin: 0 }}>No issues reported yet.</p>
                </div>
              ) : (
                reports.map((report) => {
                  const isResolved = report.status === 'resolved';

                  return (
                    <div
                      key={report._id}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #e5e7eb',
                        borderRadius: '12px',
                        padding: '1.25rem',
                        marginBottom: '1rem',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                        <div>
                          <strong style={{ fontSize: '1rem', color: '#111827' }}>
                            {getCategoryLabel(report.category)}
                          </strong>
                          <span style={{ fontSize: '0.8125rem', color: '#64748b', marginLeft: '10px' }}>
                            🚌 Bus {report.bus?.busNumber}
                          </span>
                        </div>

                        <span
                          style={{
                            background: isResolved ? '#dcfce7' : '#fef3c7',
                            color: isResolved ? '#166534' : '#92400e',
                            padding: '3px 12px',
                            borderRadius: '20px',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            textTransform: 'uppercase',
                          }}
                        >
                          {isResolved ? '✓ Resolved' : '⏳ Open / Pending Operator'}
                        </span>
                      </div>

                      <p style={{ fontSize: '0.9rem', color: '#334155', margin: '4px 0 10px' }}>
                        {report.description}
                      </p>

                      {report.relatedBookingId && (
                        <div style={{ fontSize: '0.8125rem', color: '#64748b', marginBottom: '8px' }}>
                          Related Booking ID: <span style={{ fontFamily: 'monospace' }}>{report.relatedBookingId._id}</span>
                        </div>
                      )}

                      {/* Operator Response Box */}
                      {isResolved && report.operatorResponse && (
                        <div style={{ background: '#ecfdf5', padding: '10px 14px', borderRadius: '8px', border: '1px solid #a7f3d0', marginTop: '10px' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#047857', display: 'block', marginBottom: '2px' }}>
                            Operator Response:
                          </span>
                          <p style={{ fontSize: '0.85rem', color: '#065f46', margin: 0, fontWeight: 500 }}>
                            “{report.operatorResponse}”
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
