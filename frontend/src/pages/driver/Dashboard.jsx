import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import DriverHeader from './DriverHeader';

export default function DriverDashboard() {
  const [profile, setProfile] = useState(null);
  const [cashSummary, setCashSummary] = useState({ todayCashTotal: 0, allTimeCashTotal: 0, todayBookingsCount: 0, totalCashBookingsCount: 0 });
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const [cashRes, busesRes, meRes] = await Promise.all([
          api.get('/booking/driver-cash-summary').catch(() => null),
          api.get('/bus/my-assigned-buses').catch(() => null),
          api.get('/auth/me').catch(() => null),
        ]);
        if (cashRes?.data) setCashSummary(cashRes.data);
        if (busesRes?.data) setBuses(busesRes.data.current || []);
        if (meRes?.data?.user) setProfile(meRes.data.user);
      } catch (err) {
        console.error('Failed to load driver dashboard data', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  return (
    <div>
      <DriverHeader />

      <div style={{ maxWidth: '950px', margin: '30px auto', padding: '0 1rem' }}>
        {/* Verification Status Alerts */}
        {profile?.verificationStatus === 'pending' && (
          <div style={{ background: '#fffbeb', border: '1.5px solid #fde68a', color: '#92400e', borderRadius: '14px', padding: '1rem 1.25rem', marginBottom: '1.5rem', fontWeight: 600 }}>
            ⚠️ <strong>Account Verification Pending:</strong> Your driver account is awaiting System Admin approval. Operators cannot assign you to active bus journeys until approved.
          </div>
        )}
        {profile?.verificationStatus === 'rejected' && (
          <div style={{ background: '#fef2f2', border: '1.5px solid #fca5a5', color: '#991b1b', borderRadius: '14px', padding: '1rem 1.25rem', marginBottom: '1.5rem', fontWeight: 600 }}>
            🚫 <strong>Account Verification Rejected:</strong> Your driver account verification was rejected by system admin. Please contact support.
          </div>
        )}

        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#111827', marginBottom: '0.25rem' }}>
          Driver Command Center 🧭
        </h1>
        <p style={{ color: '#6b7280', fontSize: '0.9375rem', marginBottom: '1.75rem' }}>
          Overview of assigned journeys, cash collections, and active parcel deliveries.
        </p>

        {loading ? (
          <p style={{ textAlign: 'center', marginTop: '30px' }}>Loading driver dashboard metrics...</p>
        ) : (
          <div>
            {/* Metric Cards Row */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '1.25rem',
                marginBottom: '2rem',
              }}
            >
              {/* Card 1: Today's Cash Collected */}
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
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}>
                    Today's Cash Collected
                  </span>
                  <span style={{ fontSize: '1.25rem' }}>💵</span>
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#059669', marginTop: '6px' }}>
                  ₹{cashSummary.todayCashTotal}
                </div>
                <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '4px', fontWeight: 500 }}>
                  From <strong>{cashSummary.todayBookingsCount}</strong> cash deliveries today
                </div>
              </div>

              {/* Card 2: All-Time Cash Collected */}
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
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}>
                    All-Time Cash Collected
                  </span>
                  <span style={{ fontSize: '1.25rem' }}>💰</span>
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#1d4ed8', marginTop: '6px' }}>
                  ₹{cashSummary.allTimeCashTotal}
                </div>
                <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '4px', fontWeight: 500 }}>
                  From <strong>{cashSummary.totalCashBookingsCount}</strong> total cash deliveries
                </div>
              </div>

              {/* Card 3: Active Assigned Buses */}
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
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b' }}>
                    Active Assigned Buses
                  </span>
                  <span style={{ fontSize: '1.25rem' }}>🚌</span>
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#ea580c', marginTop: '6px' }}>
                  {buses.length}
                </div>
                <div style={{ fontSize: '0.8125rem', color: '#64748b', marginTop: '4px', fontWeight: 500 }}>
                  Ready for handover & verification
                </div>
              </div>
            </div>

            {/* Quick Actions Panel */}
            <div style={{ background: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '1.5rem', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#111827', marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
                🚀 Quick Navigation Actions
              </h2>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                <Link
                  to="/driver/assigned-bus"
                  style={{
                    display: 'block',
                    padding: '1.25rem',
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderRadius: '12px',
                    textDecoration: 'none',
                    color: '#0f172a',
                    fontWeight: 700,
                  }}
                >
                  <div style={{ fontSize: '1.5rem', marginBottom: '4px' }}>🚌</div>
                  View Assigned Buses & Verification
                  <div style={{ fontSize: '0.8125rem', fontWeight: 500, color: '#64748b', marginTop: '4px' }}>
                    Process OTPs and verify parcel drop-offs.
                  </div>
                </Link>

                <Link
                  to="/driver/report-issue"
                  style={{
                    display: 'block',
                    padding: '1.25rem',
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderRadius: '12px',
                    textDecoration: 'none',
                    color: '#0f172a',
                    fontWeight: 700,
                  }}
                >
                  <div style={{ fontSize: '1.5rem', marginBottom: '4px' }}>⚠️</div>
                  Report Road Issue to Operator
                  <div style={{ fontSize: '0.8125rem', fontWeight: 500, color: '#64748b', marginTop: '4px' }}>
                    Flag breakdowns, delays, or stop issues.
                  </div>
                </Link>

                <Link
                  to="/driver/history"
                  style={{
                    display: 'block',
                    padding: '1.25rem',
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderRadius: '12px',
                    textDecoration: 'none',
                    color: '#0f172a',
                    fontWeight: 700,
                  }}
                >
                  <div style={{ fontSize: '1.5rem', marginBottom: '4px' }}>📜</div>
                  Delivery Journey History
                  <div style={{ fontSize: '0.8125rem', fontWeight: 500, color: '#64748b', marginTop: '4px' }}>
                    Review past completed deliveries.
                  </div>
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
