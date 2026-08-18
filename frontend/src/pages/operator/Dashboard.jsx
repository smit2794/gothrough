import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import OperatorHeader from './OperatorHeader';
import '../DashboardPlaceholder.css';

export default function OperatorDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);

  const [metrics, setMetrics] = useState(null);
  const [platformInfo, setPlatformInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProfileAndMetrics = async () => {
      setLoading(true);
      setError('');
      try {
        const [revRes, meRes, platformRes] = await Promise.all([
          api.get('/booking/operator-revenue').catch(() => null),
          api.get('/auth/me').catch(() => null),
          api.get('/bus/platform-info').catch(() => null),
        ]);
        if (revRes) setMetrics(revRes.data);
        if (meRes?.data?.user) setProfile(meRes.data.user);
        if (platformRes?.data) setPlatformInfo(platformRes.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard metrics');
      } finally {
        setLoading(false);
      }
    };

    fetchProfileAndMetrics();
  }, []);

  const avgFare = metrics && metrics.totalPaidBookings > 0
    ? Math.round((metrics.totalRevenue || 0) / metrics.totalPaidBookings)
    : 0;

  const handleExportCSV = () => {
    if (!metrics) return;
    const rows = [
      ['Metric', 'Value'],
      ['Total Revenue (All-Time)', `₹${metrics.totalRevenue || 0}`],
      ['This Month Revenue', `₹${metrics.thisMonthRevenue || 0}`],
      ['Online Payment Revenue', `₹${metrics.revenueByMethod?.online || 0}`],
      ['Cash Payment Revenue', `₹${metrics.revenueByMethod?.cash || 0}`],
      ['Total Paid Bookings Count', metrics.totalPaidBookings || 0],
      ['This Month Bookings Count', metrics.thisMonthBookingsCount || 0],
      ['Average Fare Per Booking', `₹${avgFare}`],
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `operator_revenue_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div>
      <OperatorHeader />

      <div style={{ maxWidth: '900px', margin: '30px auto', padding: '0 1rem' }}>
        {/* Verification Status Alerts */}
        {profile?.verificationStatus === 'pending' && (
          <div style={{ background: '#fffbeb', border: '1.5px solid #fde68a', color: '#92400e', borderRadius: '14px', padding: '1rem 1.25rem', marginBottom: '1.5rem', fontWeight: 600 }}>
            ⚠️ <strong>Account Verification Pending:</strong> Your bus operator account is awaiting System Admin approval. Certain actions (like registering new buses or assigning drivers) are restricted until approved.
          </div>
        )}
        {profile?.verificationStatus === 'rejected' && (
          <div style={{ background: '#fef2f2', border: '1.5px solid #fca5a5', color: '#991b1b', borderRadius: '14px', padding: '1rem 1.25rem', marginBottom: '1.5rem', fontWeight: 600 }}>
            🚫 <strong>Account Verification Rejected:</strong> Your operator account verification was rejected by system admin. Please contact support.
          </div>
        )}

        {/* Welcome Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #0f172a, #1e293b)',
            color: '#ffffff',
            borderRadius: '16px',
            padding: '2rem',
            marginBottom: '2rem',
            boxShadow: '0 6px 18px rgba(0,0,0,0.12)',
            display: 'flex',
            justify: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
          }}>
          <div>
            <h1 className="operator-banner-title" style={{ margin: '4px 0 0', fontSize: '1.85rem', fontWeight: 800 }}>
              🏢 {user?.name || 'Transport Company'} Operator Dashboard
            </h1>
            <p className="operator-banner-sub" style={{ margin: '6px 0 0', color: '#cbd5e1', fontSize: '0.95rem' }}>
              Manage bus routes, track revenue metrics, assign drivers, and resolve parcel delivery issues.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <Link
              to="/operator/register-bus"
              style={{
                padding: '8px 16px',
                background: '#ea580c',
                color: '#fff',
                borderRadius: '8px',
                fontWeight: 700,
                textDecoration: 'none',
                fontSize: '0.875rem',
              }}
            >
              + Register New Bus
            </Link>
            <Link
              to="/operator/my-buses"
              style={{
                padding: '8px 16px',
                background: 'rgba(255,255,255,0.15)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: '8px',
                fontWeight: 700,
                textDecoration: 'none',
                fontSize: '0.875rem',
              }}
            >
              🚌 My Buses
            </Link>
          </div>
        </div>

        {/* Read-Only Platform Operating Policies Section */}
        {platformInfo && (
          <div
            style={{
              background: 'linear-gradient(135deg, #0f172a, #1e293b)',
              color: '#ffffff',
              borderRadius: '16px',
              padding: '1.25rem 1.5rem',
              marginBottom: '2rem',
              boxShadow: '0 4px 14px rgba(0,0,0,0.06)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '1.1rem' }}>🔒</span>
                <h3 style={{ fontSize: '1rem', fontWeight: 800, margin: 0, color: '#f8fafc', letterSpacing: '0.01em' }}>
                  Platform Operating Policies (Read-Only)
                </h3>
              </div>
              <span style={{ fontSize: '0.75rem', color: '#94a3b8', background: 'rgba(255,255,255,0.08)', padding: '3px 10px', borderRadius: '12px', fontWeight: 600 }}>
                Configured by System Admin
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase' }}>
                  Platform Commission Fee
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#38bdf8', marginTop: '2px' }}>
                  {platformInfo.platformFeePercentage}%
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase' }}>
                  Max Parcel Weight Limit
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#fbbf24', marginTop: '2px' }}>
                  {platformInfo.maxParcelWeightKg} kg
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase' }}>
                  Default Cancellation Fee
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#f87171', marginTop: '2px' }}>
                  ₹{platformInfo.defaultCancellationFee}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Revenue Overview Section */}
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '10px' }}>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
              💰 Revenue & Analytics Overview
            </h2>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              {metrics && (
                <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#64748b', background: '#f1f5f9', padding: '4px 12px', borderRadius: '16px' }}>
                  Avg Fare: ₹{avgFare} / booking
                </span>
              )}
              {metrics && (
                <button
                  onClick={handleExportCSV}
                  style={{
                    padding: '6px 14px',
                    background: '#059669',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 800,
                    fontSize: '0.8125rem',
                    cursor: 'pointer',
                  }}
                >
                  📊 Export Revenue CSV
                </button>
              )}
            </div>
          </div>

          {loading && <p style={{ color: '#64748b' }}>Loading revenue metrics...</p>}
          {error && <p style={{ color: '#dc2626', fontWeight: 600 }}>{error}</p>}

          {!loading && metrics && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '1.25rem',
              }}
            >
              {/* Card 1: All-Time Gross Revenue */}
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderTop: '4px solid #166534',
                  borderRadius: '14px',
                  padding: '1.25rem',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}>
                    Gross Revenue (All-Time)
                  </div>
                  <span style={{ fontSize: '1.25rem' }}>💰</span>
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#166534', marginTop: '6px' }}>
                  ₹{(metrics.totalRevenue || 0).toLocaleString()}
                </div>
                <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '4px', fontWeight: 500 }}>
                  From <strong>{metrics.totalPaidBookings || 0}</strong> paid bookings
                </div>
              </div>

              {/* Card 1B: Platform Commission Fee */}
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderTop: '4px solid #dc2626',
                  borderRadius: '14px',
                  padding: '1.25rem',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}>
                    Platform Fee ({metrics.platformCommissionFeePercentage || 5}%)
                  </div>
                  <span style={{ fontSize: '1.25rem' }}>🏛️</span>
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#dc2626', marginTop: '6px' }}>
                  -₹{(metrics.platformCommissionAmount || 0).toLocaleString()}
                </div>
                <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '4px', fontWeight: 500 }}>
                  System platform commission
                </div>
              </div>

              {/* Card 1C: Net Operator Revenue */}
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderTop: '4px solid #059669',
                  borderRadius: '14px',
                  padding: '1.25rem',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}>
                    Net Operator Revenue
                  </div>
                  <span style={{ fontSize: '1.25rem' }}>💵</span>
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#059669', marginTop: '6px' }}>
                  ₹{(metrics.netRevenueAfterCommission || 0).toLocaleString()}
                </div>
                <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '4px', fontWeight: 500 }}>
                  Net earnings after commission
                </div>
              </div>

              {/* Card 2: This Month's Revenue */}
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderTop: '4px solid #ea580c',
                  borderRadius: '14px',
                  padding: '1.25rem',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}>
                    This Month's Revenue
                  </div>
                  <span style={{ fontSize: '1.25rem' }}>📈</span>
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#ea580c', marginTop: '6px' }}>
                  ₹{(metrics.thisMonthRevenue || 0).toLocaleString()}
                </div>
                <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '4px', fontWeight: 500 }}>
                  <strong>{metrics.thisMonthBookingsCount || 0}</strong> bookings this calendar month
                </div>
              </div>

              {/* Card 3: Online Revenue */}
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderTop: '4px solid #1d4ed8',
                  borderRadius: '14px',
                  padding: '1.25rem',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}>
                    Online Payment Revenue
                  </div>
                  <span style={{ fontSize: '1.25rem' }}>💳</span>
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#1d4ed8', marginTop: '6px' }}>
                  ₹{(metrics.revenueByMethod?.online || 0).toLocaleString()}
                </div>
                <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '4px', fontWeight: 500 }}>
                  Digital online payments
                </div>
              </div>

              {/* Card 4: Cash Revenue */}
              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderTop: '4px solid #854d0e',
                  borderRadius: '14px',
                  padding: '1.25rem',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}>
                    Cash Payment Revenue
                  </div>
                  <span style={{ fontSize: '1.25rem' }}>💵</span>
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#854d0e', marginTop: '6px' }}>
                  ₹{(metrics.revenueByMethod?.cash || 0).toLocaleString()}
                </div>
                <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '4px', fontWeight: 500 }}>
                  Collected upon handover
                </div>
              </div>
            </div>
          )}

          {/* Optional Branch Revenue Breakdown Table */}
          {!loading && metrics?.branchBreakdown && metrics.branchBreakdown.length > 1 && (
            <div style={{ marginTop: '1.5rem', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.25rem', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  🏢 Company Revenue Breakdown by Branch
                </h3>
                <span style={{ fontSize: '0.75rem', color: '#64748b', background: '#f1f5f9', padding: '3px 10px', borderRadius: '12px', fontWeight: 600 }}>
                  {metrics.branchBreakdown.length} Accounts
                </span>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      <th style={{ padding: '10px 12px' }}>Branch / Office Account</th>
                      <th style={{ padding: '10px 12px', textAlign: 'center' }}>Paid Bookings</th>
                      <th style={{ padding: '10px 12px', textAlign: 'right' }}>Total Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.branchBreakdown.map((b) => (
                      <tr key={b.operatorId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '10px 12px', fontWeight: 700, color: '#0f172a' }}>
                          🏢 {b.name} {b.operatorId === user?._id && <span style={{ fontSize: '0.75rem', color: '#ea580c' }}>(You)</span>}
                        </td>
                        <td style={{ padding: '10px 12px', textAlign: 'center', fontWeight: 600, color: '#475569' }}>
                          {b.bookingsCount}
                        </td>
                        <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 800, color: '#166534' }}>
                          ₹{(b.totalRevenue || 0).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
