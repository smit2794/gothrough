import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import OperatorHeader from './OperatorHeader';
import fleetDepotThumb from '../../assets/fleet_depot_thumbnail.jpg';
import './Dashboard.css';

export default function OperatorDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [platformInfo, setPlatformInfo] = useState(null);
  const [walletInfo, setWalletInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [revRes, meRes, platformRes, walletRes] = await Promise.all([
          api.get('/booking/operator-revenue').catch(() => null),
          api.get('/auth/me').catch(() => null),
          api.get('/bus/platform-info').catch(() => null),
          api.get('/wallet/my-wallet').catch(() => null),
        ]);
        if (cancelled) return;
        if (revRes?.data) setMetrics(revRes.data);
        if (meRes?.data?.user) setProfile(meRes.data.user);
        if (platformRes?.data) setPlatformInfo(platformRes.data);
        if (walletRes?.data) setWalletInfo(walletRes.data);
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Failed to load dashboard metrics');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const totalRevenue = metrics?.totalRevenue || 0;
  const totalPaidBookings = metrics?.totalPaidBookings || 0;
  const avgFare = totalPaidBookings > 0
    ? Math.round(totalRevenue / totalPaidBookings)
    : 0;

  // Platform policy parameters
  const commissionFee = platformInfo?.platformFeePercentage ?? metrics?.platformCommissionFeePercentage ?? 5;
  const maxWeight = platformInfo?.maxParcelWeightKg ?? 50;
  const cancellationFee = platformInfo?.defaultCancellationFee ?? 20;

  // Wallet & Commission summary
  const walletBalance = walletInfo?.balance ?? metrics?.walletBalance ?? 0;
  const minWalletBalance = walletInfo?.minWalletBalance ?? metrics?.minWalletBalance ?? platformInfo?.minWalletBalance ?? 100;
  const isLowWallet = walletInfo?.isLow ?? metrics?.isLowBalance ?? (walletBalance < minWalletBalance);
  const isParentOperator = walletInfo?.isParent ?? false;

  // Deduction & Net revenue
  const platformFeeAmount = metrics?.platformCommissionAmount ?? Math.round((totalRevenue * commissionFee) / 100);
  const netRevenue = metrics?.netRevenueAfterCommission ?? (totalRevenue - platformFeeAmount);

  // Calendar reset
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysRemaining = Math.max(0, daysInMonth - now.getDate());

  // Payment Breakdown
  const upiRevenue = metrics?.revenueByMethod?.upi || 0;
  const cashRevenue = metrics?.revenueByMethod?.cash || 0;
  const onlineRevenue = metrics?.revenueByMethod?.online || 0;
  const upiMix = totalRevenue > 0 ? Math.round((upiRevenue / totalRevenue) * 100) : 0;
  const cashRatioPercent = totalRevenue > 0 ? Math.round((cashRevenue / totalRevenue) * 100) : 0;

  // Radial progress calculations (r = 26, circumference = 2 * π * 26 ≈ 163.36)
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * cashRatioPercent) / 100;
  const isCashDominant = cashRevenue >= upiRevenue;

  const handleExportCSV = () => {
    if (!metrics) return;
    const rows = [
      ['Metric', 'Value'],
      ['Company Wallet Balance', `₹${Number(walletBalance).toFixed(2)}`],
      ['Minimum Wallet Balance', `₹${minWalletBalance}`],
      ['Total Revenue (All-Time)', `₹${totalRevenue}`],
      ['Platform Fee Percentage', `${commissionFee}%`],
      ['Commission Paid (Snapshots)', `-₹${platformFeeAmount}`],
      ['Net Operator Revenue', `₹${netRevenue}`],
      ['This Month Revenue', `₹${metrics.thisMonthRevenue || 0}`],
      ['Cash Payment Revenue', `₹${cashRevenue}`],
      ['UPI Payment Revenue', `₹${upiRevenue}`],
      ['Legacy Online Revenue', `₹${onlineRevenue}`],
      ['Total Paid Bookings Count', totalPaidBookings],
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
    <div className="op-dash-page">
      <OperatorHeader />

      <main className="op-dash-container">
        {/* Verification Status Alerts */}
        {profile?.verificationStatus === 'pending' && (
          <div className="op-dash-alert-pending">
            ⚠️ <strong>Account Verification Pending:</strong> Your bus operator account is awaiting System Admin approval. Certain actions (like registering new buses or assigning drivers) are restricted until approved.
          </div>
        )}
        {profile?.verificationStatus === 'rejected' && (
          <div className="op-dash-alert-rejected">
            🚫 <strong>Account Verification Rejected:</strong> Your operator account verification was rejected by system admin. Please contact support.
          </div>
        )}

        {/* ── Top Hero Card ── */}
        <section className="op-dash-hero">
          <div className="op-dash-hero__info">
            <div className="op-dash-hero__badge">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="2" width="16" height="20" rx="2" ry="2"/>
                <path d="M9 22v-4h6v4"/>
                <path d="M8 6h.01"/>
                <path d="M16 6h.01"/>
                <path d="M12 6h.01"/>
                <path d="M12 10h.01"/>
                <path d="M12 14h.01"/>
                <path d="M16 10h.01"/>
                <path d="M16 14h.01"/>
                <path d="M8 10h.01"/>
                <path d="M8 14h.01"/>
              </svg>
              Enterprise Fleet Management
            </div>
            <h1 className="op-dash-hero__title">
              🏢 {user?.name || 'Gujarat Travels'} Operator Dashboard
            </h1>
            <p className="op-dash-hero__sub">
              Manage bus routes, track revenue metrics, assign drivers, and resolve parcel delivery issues.
            </p>
          </div>

          <div className="op-dash-hero__actions">
            <Link to="/operator/register-bus" className="op-dash-btn-primary">
              + + Register New Bus
            </Link>
            <Link to="/operator/my-buses" className="op-dash-btn-secondary">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 6v6"/>
                <path d="M15 6v6"/>
                <path d="M2 12h19.6"/>
                <path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-.8-2.8H2"/>
                <circle cx="7" cy="18" r="2"/>
                <circle cx="15" cy="18" r="2"/>
              </svg>
              My Buses
            </Link>
          </div>
        </section>

        {/* ── Platform Operating Policies (Read-Only) ── */}
        <section className="op-dash-policies">
          <div className="op-dash-policies__hdr">
            <div className="op-dash-policies__left">
              <div className="op-dash-policies__icon-box">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
              </div>
              <div>
                <h3 className="op-dash-policies__title">Platform Operating Policies (Read-Only)</h3>
                <div className="op-dash-policies__subtitle">Global operator parameters applied to routes</div>
              </div>
            </div>
            <span className="op-dash-policies__admin-tag">Configured by System Admin</span>
          </div>

          <div className="op-dash-policies__grid">
            <div className="op-dash-policy-card">
              <div>
                <div className="op-dash-policy-card__label">Platform Commission Fee</div>
                <div className="op-dash-policy-card__value">{commissionFee}%</div>
              </div>
              <div className="op-dash-policy-card__watermark">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="19" y1="5" x2="5" y2="19"/>
                  <circle cx="6.5" cy="6.5" r="2.5"/>
                  <circle cx="17.5" cy="17.5" r="2.5"/>
                </svg>
              </div>
            </div>

            <div className="op-dash-policy-card">
              <div>
                <div className="op-dash-policy-card__label">Max Parcel Weight Limit</div>
                <div className="op-dash-policy-card__value">{maxWeight} kg</div>
              </div>
              <div className="op-dash-policy-card__watermark">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>
                  <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>
                  <path d="M7 21h10"/>
                  <path d="M12 3v18"/>
                  <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>
                </svg>
              </div>
            </div>

            <div className="op-dash-policy-card">
              <div>
                <div className="op-dash-policy-card__label">Default Cancellation Fee</div>
                <div className="op-dash-policy-card__value">₹{cancellationFee}</div>
              </div>
              <div className="op-dash-policy-card__watermark">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <line x1="16" y1="13" x2="8" y2="13"/>
                  <line x1="16" y1="17" x2="8" y2="17"/>
                  <polyline points="10 9 9 9 8 9"/>
                </svg>
              </div>
            </div>
          </div>
        </section>

        {/* ── Revenue & Analytics Overview ── */}
        <section style={{ marginBottom: '2.5rem' }}>
          <div className="op-dash-rev-hdr">
            <div className="op-dash-rev-hdr__title-wrap">
              <h2 className="op-dash-rev-hdr__title">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#a04e18" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="12" x="2" y="6" rx="2"/>
                  <circle cx="12" cy="12" r="2"/>
                  <path d="M6 12h.01M18 12h.01"/>
                </svg>
                Revenue & Analytics Overview
              </h2>
              <span className="op-dash-rev-hdr__avg-badge">
                Avg Fare: ₹{avgFare} / booking
              </span>
            </div>

            <button onClick={handleExportCSV} className="op-dash-btn-csv">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              Export Revenue CSV
            </button>
          </div>

          {loading && (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#8c7e75', background: '#fdf8f4', borderRadius: '16px' }}>
              Loading analytics and revenue metrics...
            </div>
          )}

          {error && (
            <div style={{ padding: '1rem', color: '#b91c1c', background: '#fef2f2', borderRadius: '12px', marginBottom: '1rem' }}>
              {error}
            </div>
          )}

          {!loading && (
            <>
              {/* ── Company Wallet Balance Card ── */}
              <div
                style={{
                  marginBottom: '1.25rem',
                  padding: '1rem 1.25rem',
                  borderRadius: '14px',
                  background: isLowWallet ? '#fef2f2' : '#fdf8f4',
                  border: `1.5px solid ${isLowWallet ? '#fecaca' : '#ebd9ca'}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, letterSpacing: '0.04em', textTransform: 'uppercase', color: isLowWallet ? '#b91c1c' : '#7d6e64' }}>
                    Company Prepaid Wallet Balance
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '4px' }}>
                    <span style={{ fontSize: '1.6rem', fontWeight: 900, color: isLowWallet ? '#dc2626' : '#2b221e' }}>
                      {Number(walletBalance) < 0 ? `-₹${Math.abs(Number(walletBalance)).toFixed(2)}` : `₹${Number(walletBalance).toFixed(2)}`}
                    </span>
                    <span
                      style={{
                        padding: '3px 10px',
                        borderRadius: '999px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        background: isLowWallet ? '#fee2e2' : '#ecfdf5',
                        color: isLowWallet ? '#b91c1c' : '#065f46',
                      }}
                    >
                      {isLowWallet
                        ? `Low Balance (Min ₹${minWalletBalance}) — Buses Hidden from Search`
                        : `Healthy (Min ₹${minWalletBalance})`}
                    </span>
                  </div>
                </div>

                <Link
                  to="/operator/wallet"
                  className="op-dash-btn-primary"
                  style={{ textDecoration: 'none', whiteSpace: 'nowrap' }}
                >
                  {isParentOperator ? 'Manage Wallet & Top Up →' : 'View Company Wallet →'}
                </Link>
              </div>

              {/* ── 6 Metrics Cards Grid ── */}
              <div className="op-dash-metrics-grid">
                {/* 1. Gross Revenue */}
                <div className="op-dash-metric-card">
                  <div className="op-dash-metric-card__header">
                    <span className="op-dash-metric-card__label">Gross Revenue (All-Time)</span>
                    <div className="op-dash-metric-card__icon-badge op-dash-badge--peach">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/>
                        <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>
                      </svg>
                    </div>
                  </div>
                  <div className="op-dash-metric-card__amount op-dash-amount--default">
                    ₹{totalRevenue.toLocaleString()}
                  </div>
                  <div className="op-dash-metric-card__footer">
                    <span>From {totalPaidBookings} paid bookings</span>
                    <svg width="65" height="20" viewBox="0 0 65 20" fill="none">
                      <path d="M2 16L14 12L26 15L38 7L50 10L62 3" stroke="#b45309" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                </div>

                {/* 2. Commission Paid */}
                <div className="op-dash-metric-card">
                  <div className="op-dash-metric-card__header">
                    <span className="op-dash-metric-card__label">Commission Paid ({commissionFee}% rate)</span>
                    <div className="op-dash-metric-card__icon-badge op-dash-badge--rose">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="3" y1="21" x2="21" y2="21"/>
                        <line x1="3" y1="10" x2="21" y2="10"/>
                        <polyline points="5 6 12 3 19 6"/>
                        <line x1="4" y1="10" x2="4" y2="21"/>
                        <line x1="20" y1="10" x2="20" y2="21"/>
                        <line x1="8" y1="14" x2="8" y2="17"/>
                        <line x1="12" y1="14" x2="12" y2="17"/>
                        <line x1="16" y1="14" x2="16" y2="17"/>
                      </svg>
                    </div>
                  </div>
                  <div className="op-dash-metric-card__amount op-dash-amount--negative">
                    -₹{platformFeeAmount.toLocaleString()}
                  </div>
                  <div className="op-dash-metric-card__footer">
                    <span>Deducted from prepaid wallet</span>
                    <span className="op-dash-tag-red">Snapshot ledger</span>
                  </div>
                </div>

                {/* 3. Net Operator Revenue */}
                <div className="op-dash-metric-card">
                  <div className="op-dash-metric-card__header">
                    <span className="op-dash-metric-card__label">Net Operator Revenue</span>
                    <div className="op-dash-metric-card__icon-badge op-dash-badge--peach">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z"/>
                        <path d="M2 9v1c0 1.1.9 2 2 2h1"/>
                        <circle cx="16" cy="11" r="1"/>
                      </svg>
                    </div>
                  </div>
                  <div className="op-dash-metric-card__amount op-dash-amount--accent">
                    ₹{netRevenue.toLocaleString()}
                  </div>
                  <div className="op-dash-metric-card__footer">
                    <span>Net earnings after commission</span>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#a04e18" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="7" y1="17" x2="17" y2="7"/>
                      <polyline points="7 7 17 7 17 17"/>
                    </svg>
                  </div>
                </div>

                {/* 4. This Month's Revenue */}
                <div className="op-dash-metric-card">
                  <div className="op-dash-metric-card__header">
                    <span className="op-dash-metric-card__label">This Month's Revenue</span>
                    <div className="op-dash-metric-card__icon-badge op-dash-badge--neutral">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                        <line x1="16" y1="2" x2="16" y2="6"/>
                        <line x1="8" y1="2" x2="8" y2="6"/>
                        <line x1="3" y1="10" x2="21" y2="10"/>
                      </svg>
                    </div>
                  </div>
                  <div className="op-dash-metric-card__amount op-dash-amount--default">
                    ₹{(metrics?.thisMonthRevenue || 0).toLocaleString()}
                  </div>
                  <div className="op-dash-metric-card__footer">
                    <span>{metrics?.thisMonthBookingsCount || 0} bookings this calendar month</span>
                    <span className="op-dash-tag-neutral">Cycle resets in {daysRemaining}d</span>
                  </div>
                </div>

                {/* 5. UPI Payment Revenue */}
                <div className="op-dash-metric-card">
                  <div className="op-dash-metric-card__header">
                    <span className="op-dash-metric-card__label">UPI Payment Revenue</span>
                    <div className="op-dash-metric-card__icon-badge op-dash-badge--neutral">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/>
                        <line x1="1" y1="10" x2="23" y2="10"/>
                      </svg>
                    </div>
                  </div>
                  <div className="op-dash-metric-card__amount op-dash-amount--default">
                    ₹{upiRevenue.toLocaleString()}
                  </div>
                  <div className="op-dash-metric-card__footer">
                    <span>
                      {onlineRevenue > 0
                        ? `UPI at drop-off (+₹${onlineRevenue.toLocaleString()} legacy)`
                        : 'UPI collected at branch / roadside'}
                    </span>
                    <span className="op-dash-tag-neutral">{upiMix}% mix</span>
                  </div>
                </div>

                {/* 6. Cash Payment Revenue */}
                <div className="op-dash-metric-card">
                  <div className="op-dash-metric-card__header">
                    <span className="op-dash-metric-card__label">Cash Payment Revenue</span>
                    <div className="op-dash-metric-card__icon-badge op-dash-badge--peach">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="6" width="20" height="12" rx="2"/>
                        <circle cx="12" cy="12" r="2"/>
                        <path d="M6 12h.01M18 12h.01"/>
                      </svg>
                    </div>
                  </div>
                  <div className="op-dash-metric-card__amount op-dash-amount--accent">
                    ₹{cashRevenue.toLocaleString()}
                  </div>
                  <div className="op-dash-metric-card__footer">
                    <span>Cash collected at branch / roadside</span>
                    <span className="op-dash-tag-terracotta">{cashRatioPercent}% mix</span>
                  </div>
                </div>
              </div>

              {/* ── Bottom Grid (Fleet Readiness + Payment Ratio) ── */}
              <div className="op-dash-bottom-grid">
                {/* Left Card: Fleet Readiness */}
                <div className="op-dash-fleet-card">
                  <img
                    src={fleetDepotThumb}
                    alt="Gujarat Bus Depot Fleet"
                    className="op-dash-fleet-card__thumb"
                  />
                  <div className="op-dash-fleet-card__content">
                    <div className="op-dash-fleet-card__top">
                      <span className="op-dash-fleet-card__tag">Fleet Readiness</span>
                      <span className="op-dash-fleet-card__status">
                        <span className="op-dash-fleet-card__dot"></span>
                        Active Route Monitoring
                      </span>
                    </div>
                    <h3 className="op-dash-fleet-card__title">
                      Schedule buses and reconcile parcels in realtime
                    </h3>
                    <p className="op-dash-fleet-card__desc">
                      Keep vehicle manifests synced across all Gujarat terminals and track trip completion rates directly from your fleet logs.
                    </p>
                  </div>
                </div>

                {/* Right Card: Payment Ratio */}
                <div className="op-dash-ratio-card">
                  <div className="op-dash-ratio-card__top">
                    <span className="op-dash-ratio-card__title">Payment Ratio</span>
                    <span className="op-dash-ratio-card__badge">Cash vs UPI</span>
                  </div>

                  <div className="op-dash-ratio-card__body">
                    <div className="op-dash-donut-wrap">
                      <svg width="72" height="72" viewBox="0 0 72 72">
                        <circle
                          cx="36"
                          cy="36"
                          r="26"
                          stroke="#ebd9ca"
                          strokeWidth="8"
                          fill="transparent"
                        />
                        <circle
                          cx="36"
                          cy="36"
                          r="26"
                          stroke="#a04e18"
                          strokeWidth="8"
                          fill="transparent"
                          strokeDasharray={circumference}
                          strokeDashoffset={strokeDashoffset}
                          strokeLinecap="round"
                          transform="rotate(-90 36 36)"
                        />
                      </svg>
                      <span className="op-dash-donut-label">{cashRatioPercent}%</span>
                    </div>

                    <div className="op-dash-ratio-info">
                      <div className="op-dash-ratio-info__title">
                        {isCashDominant ? 'Cash Dominant' : 'UPI Dominant'}
                      </div>
                      <div className="op-dash-ratio-info__desc">
                        Cash: ₹{cashRevenue.toLocaleString()} • UPI: ₹{upiRevenue.toLocaleString()}
                        {onlineRevenue > 0 ? ` • Legacy Online: ₹${onlineRevenue.toLocaleString()}` : ''}
                      </div>
                    </div>
                  </div>

                  <Link to="/operator/wallet" className="op-dash-ratio-card__link">
                    View wallet ledger →
                  </Link>
                </div>
              </div>

              {/* Optional Branch Breakdown Table */}
              {metrics?.branchBreakdown && metrics.branchBreakdown.length > 1 && (
                <div className="op-dash-branch-table-wrap">
                  <div className="op-dash-branch-table-hdr">
                    <h3>🏢 Company Revenue Breakdown by Branch</h3>
                    <span style={{ fontSize: '0.75rem', color: '#7d6e64', background: '#eee4db', padding: '3px 10px', borderRadius: '12px', fontWeight: 600 }}>
                      {metrics.branchBreakdown.length} Accounts
                    </span>
                  </div>

                  <div style={{ overflowX: 'auto' }}>
                    <table className="op-dash-branch-table">
                      <thead>
                        <tr>
                          <th>Branch / Office Account</th>
                          <th style={{ textAlign: 'center' }}>Paid Bookings</th>
                          <th style={{ textAlign: 'right' }}>Total Revenue</th>
                        </tr>
                      </thead>
                      <tbody>
                        {metrics.branchBreakdown.map((b) => (
                          <tr key={b.operatorId}>
                            <td style={{ fontWeight: 700, color: '#2b221e' }}>
                              🏢 {b.name} {b.operatorId === user?._id && <span style={{ fontSize: '0.75rem', color: '#a04e18' }}>(You)</span>}
                            </td>
                            <td style={{ textAlign: 'center', fontWeight: 600, color: '#475569' }}>
                              {b.bookingsCount}
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 800, color: '#a04e18' }}>
                              ₹{(b.totalRevenue || 0).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* ── Footer ── */}
        <footer className="op-dash-footer">
          <div className="op-dash-footer__left">
            <div className="op-dash-footer__badge">🚌</div>
            <span>
              © 2026 {user?.name || 'Gujarat Travels'} Bus Operations Portal. All rights reserved.
            </span>
          </div>
          <div className="op-dash-footer__right">
            <a href="#support" className="op-dash-footer__link">Support Desk</a>
            <a href="#depots" className="op-dash-footer__link">Regional Depots</a>
          </div>
        </footer>
      </main>
    </div>
  );
}
