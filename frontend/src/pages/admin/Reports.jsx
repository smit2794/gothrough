import { useState, useEffect } from 'react';
import AdminHeader from './AdminHeader';
import api from '../../api/axios';

export default function AdminReports() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReport = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/admin/reports-summary');
      setReport(res.data.report || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load system reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  const handleExportCSV = () => {
    if (!report) return;
    const rows = [
      ['Metric', 'Value'],
      ['Total Network Gross Revenue', `₹${report.totalGrossRevenue || 0}`],
      ['Platform Commission Rate', `${report.platformCommissionFeePercentage || 5}%`],
      ['Total Platform Commission Earned', `₹${report.totalPlatformCommission || 0}`],
      ['Net Operator Revenue Payout', `₹${report.netOperatorRevenue || 0}`],
      ['Total Bookings Count', report.totalBookingsCount || 0],
      ['Total Paid Bookings Count', report.totalPaidBookingsCount || 0],
      ['Delivered Parcels', report.statusCounts?.delivered || 0],
      ['In Transit Parcels', report.statusCounts?.in_transit || 0],
      ['Waiting For Pickup', report.statusCounts?.waiting_for_pickup || 0],
      ['Cancelled Bookings', report.statusCounts?.cancelled || 0],
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `gothrough_system_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <AdminHeader />

      <main style={{ maxWidth: '1100px', margin: '0 auto', padding: '1.75rem 1rem 3rem' }}>
        <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0f172a', margin: '0 0 4px', letterSpacing: '-0.02em' }}>
              System Analytics & Financial Reports 📊
            </h1>
            <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>
              Comprehensive performance metrics, revenue commission distribution, and parcel delivery analytics.
            </p>
          </div>

          {report && (
            <button
              onClick={handleExportCSV}
              style={{
                padding: '10px 20px',
                background: '#059669',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                fontSize: '0.875rem',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(5, 150, 105, 0.2)',
              }}
            >
              📥 Export System Report (CSV)
            </button>
          )}
        </div>

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', padding: '0.875rem 1rem', borderRadius: '12px', marginBottom: '1.25rem', fontWeight: 600 }}>
            ⚠️ {error}
          </div>
        )}

        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            Generating system performance report...
          </div>
        ) : !report ? (
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            No report data available.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
            {/* Financial Overview Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderTop: '4px solid #166534', borderRadius: '16px', padding: '1.35rem', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b' }}>
                  Network Gross Revenue
                </div>
                <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#166534', marginTop: '6px' }}>
                  ₹{(report.totalGrossRevenue || 0).toLocaleString()}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '4px' }}>
                  From {report.totalPaidBookingsCount || 0} paid bookings
                </div>
              </div>

              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderTop: '4px solid #ea580c', borderRadius: '16px', padding: '1.35rem', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b' }}>
                  Platform Commission ({report.platformCommissionFeePercentage || 5}%)
                </div>
                <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#ea580c', marginTop: '6px' }}>
                  ₹{(report.totalPlatformCommission || 0).toLocaleString()}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '4px' }}>
                  Platform earnings fee
                </div>
              </div>

              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderTop: '4px solid #0284c7', borderRadius: '16px', padding: '1.35rem', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b' }}>
                  Net Operator Payouts
                </div>
                <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#0284c7', marginTop: '6px' }}>
                  ₹{(report.netOperatorRevenue || 0).toLocaleString()}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '4px' }}>
                  Distributed to fleet operators
                </div>
              </div>
            </div>

            {/* Delivery Status Distribution */}
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem' }}>
                📦 Delivery Status Breakdown
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '12px', padding: '1rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#15803d' }}>{report.statusCounts?.delivered || 0}</div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#166534', marginTop: '2px' }}>✓ Delivered</div>
                </div>

                <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '1rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#1d4ed8' }}>{report.statusCounts?.in_transit || 0}</div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1e40af', marginTop: '2px' }}>⚡ In Transit</div>
                </div>

                <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '12px', padding: '1rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#b45309' }}>{report.statusCounts?.waiting_for_pickup || 0}</div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#92400e', marginTop: '2px' }}>⏱ Waiting Pickup</div>
                </div>

                <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '12px', padding: '1rem', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#b91c1c' }}>{report.statusCounts?.cancelled || 0}</div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#991b1b', marginTop: '2px' }}>✕ Cancelled</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
