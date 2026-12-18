import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AdminHeader from './AdminHeader';
import api from '../../api/axios';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/dashboard-stats');
      setStats(res.data.stats);
      setActivity(res.data.recentActivity || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin dashboard stats');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <AdminHeader />

      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '1.75rem 1rem 3rem' }}>
        {/* Page Title Header */}
        <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0f172a', margin: '0 0 4px', letterSpacing: '-0.02em' }}>
              System Overview & Operations
            </h1>
            <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>
              Real-time platform metrics, user verification queues, and system issue management.
            </p>
          </div>
          <button
            onClick={fetchStats}
            style={{
              padding: '8px 16px',
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: '10px',
              fontSize: '0.8125rem',
              fontWeight: 700,
              color: '#334155',
              cursor: 'pointer',
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            }}
          >
            🔄 Refresh Stats
          </button>
        </div>

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', padding: '1rem', borderRadius: '12px', marginBottom: '1.5rem', fontWeight: 600 }}>
            ⚠️ {error}
          </div>
        )}

        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b', fontSize: '0.95rem' }}>
            Loading platform statistics...
          </div>
        ) : (
          stats && (
            <>
              {/* Action Required Alert Cards (Pending Verifications & Open Issues) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', marginBottom: '1.75rem' }}>
                {/* Pending Verifications Alert Card */}
                <div
                  style={{
                    background: stats.pendingVerifications > 0 ? '#fffbeb' : '#ffffff',
                    border: stats.pendingVerifications > 0 ? '1.5px solid #fde68a' : '1px solid #e2e8f0',
                    borderRadius: '16px',
                    padding: '1.25rem 1.5rem',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
                    display: 'flex',
                    justify: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: stats.pendingVerifications > 0 ? '#b45309' : '#64748b' }}>
                      Action Needed
                    </span>
                    <h3 style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0f172a', margin: '4px 0 2px' }}>
                      {stats.pendingVerifications} Pending Approvals
                    </h3>
                    <p style={{ fontSize: '0.8125rem', color: '#64748b', margin: 0 }}>
                      Drivers & Operators awaiting account verification
                    </p>
                  </div>
                  <Link
                    to="/admin/verify-users"
                    style={{
                      padding: '8px 16px',
                      background: stats.pendingVerifications > 0 ? '#d97706' : '#0f172a',
                      color: '#ffffff',
                      borderRadius: '10px',
                      fontSize: '0.8125rem',
                      fontWeight: 700,
                      textDecoration: 'none',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Review Queue →
                  </Link>
                </div>

                {/* Open Issues Alert Card */}
                <div
                  style={{
                    background: stats.openIssues > 0 ? '#fef2f2' : '#ffffff',
                    border: stats.openIssues > 0 ? '1.5px solid #fca5a5' : '1px solid #e2e8f0',
                    borderRadius: '16px',
                    padding: '1.25rem 1.5rem',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
                    display: 'flex',
                    justify: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: stats.openIssues > 0 ? '#991b1b' : '#64748b' }}>
                      System Health
                    </span>
                    <h3 style={{ fontSize: '1.35rem', fontWeight: 900, color: '#0f172a', margin: '4px 0 2px' }}>
                      {stats.openIssues} Open Issues
                    </h3>
                    <p style={{ fontSize: '0.8125rem', color: '#64748b', margin: 0 }}>
                      Driver-reported breakdowns & parcel incidents
                    </p>
                  </div>
                  <Link
                    to="/admin/issues"
                    style={{
                      padding: '8px 16px',
                      background: stats.openIssues > 0 ? '#dc2626' : '#0f172a',
                      color: '#ffffff',
                      borderRadius: '10px',
                      fontSize: '0.8125rem',
                      fontWeight: 700,
                      textDecoration: 'none',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Resolve Issues →
                  </Link>
                </div>
              </div>

              {/* Main KPI Stats Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
                {/* Total Revenue */}
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.25rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '4px' }}>
                    💰 Platform Revenue
                  </div>
                  <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#047857', letterSpacing: '-0.02em' }}>
                    ₹{stats.bookings?.revenue?.toLocaleString() || 0}
                  </div>
                  <div style={{ fontSize: '0.775rem', color: '#64748b', marginTop: '4px' }}>
                    Across all paid parcel bookings
                  </div>
                </div>

                {/* Total Bookings */}
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.25rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '4px' }}>
                    📦 Total Bookings
                  </div>
                  <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.02em' }}>
                    {stats.bookings?.total || 0}
                  </div>
                  <div style={{ fontSize: '0.775rem', color: '#64748b', marginTop: '4px' }}>
                    All-time customer delivery bookings
                  </div>
                </div>

                {/* Total Buses */}
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.25rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '4px' }}>
                    🚌 Registered Buses
                  </div>
                  <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#1e40af', letterSpacing: '-0.02em' }}>
                    {stats.buses?.total || 0}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '4px', display: 'flex', gap: '6px' }}>
                    <span>Scheduled: {stats.buses?.scheduled || 0}</span> | <span>Active: {stats.buses?.inProgress || 0}</span>
                  </div>
                </div>

                {/* Total Users & Breakdown */}
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.25rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '4px' }}>
                    👥 Registered Users
                  </div>
                  <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#ea580c', letterSpacing: '-0.02em' }}>
                    {stats.users?.total || 0}
                  </div>
                  <div style={{ fontSize: '0.73rem', color: '#475569', marginTop: '4px' }}>
                    Cust: {stats.users?.customers} | Drv: {stats.users?.drivers} | Op: {stats.users?.operators}
                  </div>
                </div>

                {/* New Signups (7 Days) */}
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.25rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', marginBottom: '4px' }}>
                    📈 New Signups (7 Days)
                  </div>
                  <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#7c3aed', letterSpacing: '-0.02em' }}>
                    {stats.users?.newSignups7Days || 0}
                  </div>
                  <div style={{ fontSize: '0.775rem', color: '#64748b', marginTop: '4px' }}>
                    New registrations this week
                  </div>
                </div>
              </div>

              {/* Grid: Quick Navigation Shortcuts & Recent Activity Log */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
                {/* Quick Navigation Panel */}
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem' }}>
                    ⚡ Admin Quick Actions
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <Link to="/admin/verify-users" style={actionBtnStyle('#fffbeb', '#b45309', '#fde68a')}>
                      📋 Verify Users
                    </Link>
                    <Link to="/admin/users" style={actionBtnStyle('#f1f5f9', '#334155', '#cbd5e1')}>
                      👥 Manage Users
                    </Link>
                    <Link to="/admin/bookings" style={actionBtnStyle('#ecfdf5', '#047857', '#a7f3d0')}>
                      📦 All Bookings
                    </Link>
                    <Link to="/admin/buses" style={actionBtnStyle('#eff6ff', '#1d4ed8', '#bfdbfe')}>
                      🚌 All Buses
                    </Link>
                    <Link to="/admin/issues" style={actionBtnStyle('#fef2f2', '#b91c1c', '#fca5a5')}>
                      ⚠️ Resolve Issues
                    </Link>
                    <Link to="/admin/complaints" style={actionBtnStyle('#fef3c7', '#92400e', '#fde68a')}>
                      💬 Complaints
                    </Link>
                    <Link to="/admin/wallets" style={actionBtnStyle('#eff6ff', '#1d4ed8', '#bfdbfe')}>
                      💳 Operator Wallets
                    </Link>
                    <Link to="/admin/settings" style={actionBtnStyle('#faf5ff', '#6b21a8', '#e9d5ff')}>
                      ⚙️ Platform Settings
                    </Link>
                    <Link to="/admin/reports" style={actionBtnStyle('#f8fafc', '#0f172a', '#cbd5e1')}>
                      📊 Reports & CSV
                    </Link>
                  </div>
                </div>

                {/* Recent Platform Activity Log */}
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem' }}>
                    📋 Recent Activity Stream
                  </h3>

                  {activity.length === 0 ? (
                    <div style={{ color: '#94a3b8', fontSize: '0.875rem', fontStyle: 'italic', padding: '1rem 0' }}>
                      No recent platform events recorded yet.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {activity.map((item, idx) => (
                        <div
                          key={idx}
                          style={{
                            padding: '10px 12px',
                            background: '#f8fafc',
                            border: '1px solid #f1f5f9',
                            borderRadius: '10px',
                            display: 'flex',
                            justify: 'space-between',
                            alignItems: 'center',
                            gap: '8px',
                          }}
                        >
                          <div style={{ fontSize: '0.85rem', color: '#1e293b', fontWeight: 600 }}>
                            {item.type === 'user_signup' && '👤 '}
                            {item.type === 'new_booking' && '📦 '}
                            {item.type === 'issue_reported' && '⚠️ '}
                            {item.text}
                          </div>
                          <span style={{ fontSize: '0.725rem', color: '#94a3b8', whiteSpace: 'nowrap' }}>
                            {new Date(item.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )
        )}
      </main>
    </div>
  );
}

function actionBtnStyle(bg, color, border) {
  return {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '12px 10px',
    background: bg,
    color: color,
    border: `1px solid ${border}`,
    borderRadius: '10px',
    fontWeight: 700,
    fontSize: '0.8125rem',
    textDecoration: 'none',
    textAlign: 'center',
    transition: 'transform 0.15s ease',
  };
}
