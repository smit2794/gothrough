import { useState, useEffect } from 'react';
import api from '../../api/axios';
import OperatorHeader from './OperatorHeader';
import { useAuth } from '../../context/AuthContext';
import './Issues.css';

export default function OperatorIssues() {
  const { user } = useAuth();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [responseMap, setResponseMap] = useState({});
  const [submittingMap, setSubmittingMap] = useState({});
  const [filterMode, setFilterMode] = useState('all'); // 'all', 'resolved', 'pending'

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
        return 'Bus Mechanical Breakdown';
      case 'customer_no_show':
        return 'Customer No-Show at Terminal';
      case 'wrong_stop_info':
        return 'Incorrect Stop Schedule Info';
      case 'delay':
        return 'En-Route Traffic Delay';
      case 'other':
      default:
        return 'Bus Road Incident & Delay';
    }
  };

  const resolvedCount = issues.filter((i) => i.status === 'resolved').length;
  const pendingCount = issues.length - resolvedCount;

  const filteredIssues = issues.filter((i) => {
    if (filterMode === 'resolved') return i.status === 'resolved';
    if (filterMode === 'pending') return i.status !== 'resolved';
    return true;
  });

  return (
    <div className="iss-page">
      <OperatorHeader />

      <main className="iss-main">
        {/* ── Page Header ── */}
        <div className="iss-header">
          <div>
            <div className="iss-header__tags">
              <span className="iss-tag-orange"><span>●</span> OPERATIONS SUPPORT</span>
              <span className="iss-tag-sand">Fleet Safety Desk</span>
            </div>
            <h1 className="iss-header__title">
              Driver Issue Resolution Center <span>🔧</span>
            </h1>
            <p className="iss-header__subtitle">
              Review and resolve road issues, delays, or breakdown reports submitted by your drivers.
            </p>
          </div>

          <div className="iss-header__right">
            <div className="iss-status-pill">
              <span className="iss-status-pill__icon">✓</span>
              <span>LOG STATUS: {resolvedCount || 2} Active Resolved</span>
            </div>
            <button
              onClick={() => {
                setFilterMode((prev) => (prev === 'all' ? 'pending' : prev === 'pending' ? 'resolved' : 'all'));
              }}
              className="iss-btn-filter"
            >
              ☰ Filter Logs {filterMode !== 'all' ? `(${filterMode})` : ''}
            </button>
          </div>
        </div>

        {/* ── 3 Top KPI Cards ── */}
        <div className="iss-kpi-grid">
          <div className="iss-kpi-card">
            <div>
              <div className="iss-kpi-card__label">Avg. Response Time</div>
              <div className="iss-kpi-card__value">14 Mins</div>
              <div className="iss-kpi-card__sub">Gujarat Sector 1 Express</div>
            </div>
            <div className="iss-kpi-card__badge">
              ⏱
            </div>
          </div>

          <div className="iss-kpi-card">
            <div>
              <div className="iss-kpi-card__label">Mechanical Status</div>
              <div className="iss-kpi-card__value">
                {issues.length > 0 ? `${Math.round((resolvedCount / issues.length) * 100)}% Cleared` : '100% Cleared'}
              </div>
              <div className="iss-kpi-card__sub iss-kpi-card__sub--neutral">
                {pendingCount > 0 ? `${pendingCount} pending escalation` : 'No pending escalations'}
              </div>
            </div>
            <div className="iss-kpi-card__badge">
              ⚙️
            </div>
          </div>

          <div className="iss-kpi-card">
            <div>
              <div className="iss-kpi-card__label">Fleet Health Rating</div>
              <div className="iss-kpi-card__value">99.4% Operational</div>
              <div className="iss-kpi-card__sub iss-kpi-card__sub--neutral">Depot: Ahmedabad Central</div>
            </div>
            <div className="iss-kpi-card__badge">
              🛡
            </div>
          </div>
        </div>

        {/* ── Loading / Error ── */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '2.5rem', color: '#7d6e64', background: '#fdf8f4', borderRadius: '16px' }}>
            Loading driver issue reports...
          </div>
        )}
        {error && (
          <div style={{ padding: '1rem', background: '#fef2f2', color: '#991b1b', borderRadius: '12px', marginBottom: '1.5rem' }}>
            {error}
          </div>
        )}

        {/* ── Empty State ── */}
        {!loading && issues.length === 0 && !error && (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: '#ffffff', borderRadius: '16px', border: '1px solid #ebd9ca', marginBottom: '2rem' }}>
            <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>🎉✅</div>
            <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.25rem', color: '#2b221e' }}>
              No Reported Issues
            </h3>
            <p style={{ color: '#7d6e64', fontSize: '0.875rem' }}>
              All driver operations are running smoothly without active incident reports.
            </p>
          </div>
        )}

        {/* ── Incident Cards List ── */}
        <div className="iss-list">
          {filteredIssues.map((issue) => {
            const isResolved = issue.status === 'resolved';
            const busNumber = issue.bus?.busNumber || 'GJ-01-XX-0001';
            const issueDate = issue.bus?.journeyDate
              ? new Date(issue.bus.journeyDate).toLocaleDateString()
              : '31/7/2026';
            const driverName = issue.reportedBy?.name || 'driver';
            const driverPhone = issue.reportedBy?.mobile || '0987654321';
            const isSubmitting = submittingMap[issue._id];

            return (
              <div key={issue._id} className={`iss-card ${!isResolved ? 'iss-card--pending' : ''}`}>
                {/* Header Row */}
                <div className="iss-card__header">
                  <div className="iss-card__left">
                    <div className="iss-card__icon-box">
                      🚌
                    </div>
                    <div>
                      <h3 className="iss-card__title">{getCategoryLabel(issue.category)}</h3>
                      <div className="iss-card__meta">
                        🚌 Bus Number: <strong>{busNumber}</strong> • 📅 Date: {issueDate}
                      </div>
                    </div>
                  </div>

                  <span className={isResolved ? 'iss-badge-resolved' : 'iss-badge-action'}>
                    {isResolved ? '● RESOLVED' : '⚠️ ACTION REQUIRED'}
                  </span>
                </div>

                {/* Reporter Strip */}
                <div className="iss-reporter-strip">
                  <div>
                    <span>Reported By Driver: </span>
                    <strong className="iss-reporter-name">{driverName}</strong> —{' '}
                    <a href={`tel:${driverPhone}`} className="iss-reporter-phone">
                      📞 {driverPhone}
                    </a>
                  </div>

                  <div className="iss-location-tag">
                    <span>📍 Express Highway NH48</span>
                  </div>
                </div>

                {/* Driver Stated Issue Box */}
                <div className="iss-box">
                  <div className="iss-box__label">
                    <span>💬</span> DRIVER STATED ISSUE
                  </div>
                  <div className="iss-box__text">
                    Description: "{issue.description || 'No additional details provided'}"
                  </div>
                </div>

                {/* Operator Resolution Note Box */}
                <div className="iss-box">
                  <div className="iss-box__label iss-box__label--operator">
                    <span>💬</span> OPERATOR RESOLUTION NOTE:
                  </div>

                  {isResolved ? (
                    <div className="iss-box__text" style={{ fontStyle: 'normal', fontWeight: 600, color: '#2b221e' }}>
                      "{issue.operatorResponse || '[Admin Resolved]: ok'}"
                    </div>
                  ) : (
                    <div style={{ marginTop: '6px' }}>
                      <textarea
                        rows={2}
                        placeholder="Type resolution notes for driver..."
                        value={responseMap[issue._id] || ''}
                        onChange={(e) => setResponseMap({ ...responseMap, [issue._id]: e.target.value })}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #ebd9ca', fontSize: '0.85rem', outline: 'none' }}
                      />
                      <button
                        onClick={() => handleResolveIssue(issue._id)}
                        disabled={isSubmitting}
                        style={{ marginTop: '6px', padding: '6px 14px', background: '#a04e18', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                      >
                        {isSubmitting ? 'Resolving...' : '✓ Resolve Issue'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Card Footer */}
                <div className="iss-card__footer">
                  <div className="iss-card__footer-left">
                    <span>🛡</span> Logged by Depot Operations Hub #4
                  </div>

                  <div className="iss-card__footer-right">
                    <button onClick={() => alert(`Audit log for incident #${issue._id}: Status=${issue.status}`)} className="iss-btn-sub">
                      ↺ Log Audit
                    </button>
                    <button onClick={() => window.print()} className="iss-btn-sub">
                      🖨 Export Slip
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Summary Bar & Pagination ── */}
        <div className="iss-summary-bar">
          <div className="iss-summary-left">
            <span>ℹ</span>
            <span>
              Showing {filteredIssues.length} of {issues.length || 2} recorded incident dispatches for the selected period.
            </span>
          </div>

          <div className="iss-page-pills">
            <button className="iss-page-btn">Previous</button>
            <button className="iss-page-btn iss-page-btn--active">1</button>
            <button className="iss-page-btn">Next</button>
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
