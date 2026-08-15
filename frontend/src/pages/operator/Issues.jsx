import { useState, useEffect } from 'react';
import api from '../../api/axios';
import OperatorHeader from './OperatorHeader';

export default function OperatorIssues() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [responseMap, setResponseMap] = useState({});
  const [submittingMap, setSubmittingMap] = useState({});

  const fetchIssues = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/issue/operator-issues');
      setIssues(res.data.issues || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load reported issues');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIssues();
  }, []);

  const handleResolveIssue = async (issueId) => {
    const responseText = responseMap[issueId] || '';

    setSubmittingMap((prev) => ({ ...prev, [issueId]: true }));
    try {
      const res = await api.patch(`/issue/${issueId}/resolve`, {
        operatorResponse: responseText.trim(),
      });

      setIssues((prev) =>
        prev.map((iss) => (iss._id === issueId ? res.data.issue : iss))
      );
      alert('Issue marked as resolved!');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to resolve issue');
    } finally {
      setSubmittingMap((prev) => ({ ...prev, [issueId]: false }));
    }
  };

  const getCategoryLabel = (cat) => {
    switch (cat) {
      case 'breakdown':
        return '🚍 Bus Mechanical Breakdown';
      case 'customer_no_show':
        return '👤 Customer No-Show';
      case 'wrong_stop_info':
        return '📍 Incorrect Stop Info';
      case 'delay':
        return '⏱ Route Delay';
      case 'other':
      default:
        return '⚠️ Other Issue';
    }
  };

  return (
    <div>
      <OperatorHeader />

      <div style={{ maxWidth: '900px', margin: '30px auto', padding: '0 1rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#111827', marginBottom: '0.25rem' }}>
          Driver Issue Resolution Center 🛠️
        </h1>
        <p style={{ color: '#6b7280', fontSize: '0.9375rem', marginBottom: '1.75rem' }}>
          Review and resolve road issues, delays, or breakdown reports submitted by your drivers.
        </p>

        {loading && <p style={{ textAlign: 'center', marginTop: '40px' }}>Loading reported issues...</p>}
        {error && <p style={{ color: '#dc2626', textAlign: 'center', marginTop: '40px' }}>{error}</p>}

        {!loading && !error && issues.length === 0 && (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: '#fff', borderRadius: '16px', border: '1px solid #e5e7eb', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
            <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>🎉✅</div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#111827', marginBottom: '0.5rem' }}>
              No Reported Issues
            </h2>
            <p style={{ color: '#6b7280', fontSize: '0.9rem' }}>
              All driver operations are running smoothly without active issue reports.
            </p>
          </div>
        )}

        {issues.map((issue) => {
          const isResolved = issue.status === 'resolved';

          return (
            <div
              key={issue._id}
              style={{
                background: isResolved ? '#f8fafc' : '#ffffff',
                border: '1px solid #e5e7eb',
                borderLeft: isResolved ? '4px solid #10b981' : '4px solid #f59e0b',
                borderRadius: '14px',
                padding: '1.5rem',
                marginBottom: '1.25rem',
                boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
              }}
            >
              {/* Header Row */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    {getCategoryLabel(issue.category)}
                  </h3>
                  <span style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 500, marginTop: '2px', display: 'block' }}>
                    🚌 Bus Number: <strong>{issue.bus?.busNumber}</strong> | 📅 Date:{' '}
                    {issue.bus?.journeyDate ? new Date(issue.bus.journeyDate).toLocaleDateString() : 'N/A'}
                  </span>
                </div>

                <span
                  style={{
                    background: isResolved ? '#dcfce7' : '#fef3c7',
                    color: isResolved ? '#166534' : '#92400e',
                    fontSize: '0.8125rem',
                    fontWeight: 800,
                    padding: '4px 12px',
                    borderRadius: '20px',
                    textTransform: 'uppercase',
                  }}
                >
                  {isResolved ? '✓ Resolved' : '⚠️ Action Required'}
                </span>
              </div>

              {/* Driver info & Details */}
              <div style={{ background: '#f1f5f9', padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '12px', fontSize: '0.875rem' }}>
                <div>
                  <strong>Reported By Driver:</strong> 👤 {issue.reportedBy?.name || 'Driver'} —{' '}
                  <a href={`tel:${issue.reportedBy?.mobile}`} style={{ color: '#0284c7', textDecoration: 'none', fontWeight: 700 }}>
                    📞 {issue.reportedBy?.mobile || 'N/A'}
                  </a>
                </div>
                <div style={{ marginTop: '4px', color: '#334155' }}>
                  <strong>Description:</strong> “{issue.description}”
                </div>
                {issue.relatedBookingId && (
                  <div style={{ marginTop: '4px', color: '#64748b', fontSize: '0.8125rem' }}>
                    Related Booking ID: <span style={{ fontFamily: 'monospace' }}>{issue.relatedBookingId._id}</span>
                  </div>
                )}
              </div>

              {/* Action Box / Response */}
              {isResolved ? (
                <div style={{ background: '#ecfdf5', padding: '10px 14px', borderRadius: '8px', border: '1px solid #a7f3d0' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#047857', display: 'block', marginBottom: '2px' }}>
                    Operator Resolution Note:
                  </span>
                  <p style={{ fontSize: '0.875rem', color: '#065f46', margin: 0, fontWeight: 500 }}>
                    “{issue.operatorResponse}”
                  </p>
                </div>
              ) : (
                <div style={{ marginTop: '1rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#475569', marginBottom: '6px' }}>
                    Operator Resolution Response / Instructions to Driver:
                  </label>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      placeholder="e.g. Sent backup bus / Contacted customer to confirm pickup..."
                      value={responseMap[issue._id] || ''}
                      onChange={(e) => setResponseMap({ ...responseMap, [issue._id]: e.target.value })}
                      style={{ flex: 1, minWidth: '240px', padding: '8px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }}
                    />
                    <button
                      onClick={() => handleResolveIssue(issue._id)}
                      disabled={submittingMap[issue._id]}
                      style={{
                        padding: '8px 18px',
                        background: '#059669',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '8px',
                        fontWeight: 800,
                        fontSize: '0.875rem',
                        cursor: 'pointer',
                      }}
                    >
                      {submittingMap[issue._id] ? 'Saving...' : '✓ Mark Resolved'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
