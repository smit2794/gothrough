import { useState, useEffect } from 'react';
import AdminHeader from './AdminHeader';
import api from '../../api/axios';

export default function AdminBookings() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Selected customer for drill-down view
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerBookings, setCustomerBookings] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchCustomerSummaries = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/admin/bookings', { params: { search } });
      setCustomers(res.data.customers || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load customer booking summaries');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchCustomerSummaries();
    }, 300);
    return () => clearTimeout(delayDebounce);
  }, [search]);

  const handleSelectCustomer = async (cust) => {
    setSelectedCustomer(cust);
    try {
      setDetailLoading(true);
      const res = await api.get(`/admin/customers/${cust._id}/bookings`);
      setCustomerBookings(res.data.bookings || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load customer bookings');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleBackToCustomers = () => {
    setSelectedCustomer(null);
    setCustomerBookings([]);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <AdminHeader />

      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '1.75rem 1rem 3rem' }}>
        {/* Header Title */}
        <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0f172a', margin: '0 0 4px', letterSpacing: '-0.02em' }}>
              {selectedCustomer ? `Bookings for ${selectedCustomer.name}` : 'Platform Bookings by Customer'}
            </h1>
            <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>
              {selectedCustomer
                ? `Customer Email: ${selectedCustomer.email} | Mobile: ${selectedCustomer.mobile}`
                : 'Customer-grouped breakdown of parcel delivery bookings across the network.'}
            </p>
          </div>

          {selectedCustomer ? (
            <button
              onClick={handleBackToCustomers}
              style={{
                padding: '8px 18px',
                background: '#0f172a',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                fontSize: '0.875rem',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              ← Back to All Customers
            </button>
          ) : (
            <button
              onClick={fetchCustomerSummaries}
              style={{
                padding: '8px 16px',
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '10px',
                fontSize: '0.8125rem',
                fontWeight: 700,
                color: '#334155',
                cursor: 'pointer',
              }}
            >
              🔄 Refresh List
            </button>
          )}
        </div>

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', padding: '0.875rem 1rem', borderRadius: '12px', marginBottom: '1.25rem', fontWeight: 600 }}>
            ⚠️ {error}
          </div>
        )}

        {/* Search Bar (Only shown on Customer List view) */}
        {!selectedCustomer && (
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.25rem', marginBottom: '1.5rem' }}>
            <input
              type="text"
              placeholder="🔍 Search customer by name, email, or mobile..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 14px',
                border: '1.5px solid #cbd5e1',
                borderRadius: '10px',
                fontSize: '0.9rem',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>
        )}

        {/* VIEW 1: Customer Grouped Summary List */}
        {!selectedCustomer && (
          loading ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
              Loading customer booking summaries...
            </div>
          ) : customers.length === 0 ? (
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '3rem', textAlign: 'center', color: '#64748b' }}>
              No customers found matching your search.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
              {customers.map((c) => (
                <div
                  key={c._id}
                  onClick={() => handleSelectCustomer(c)}
                  style={{
                    background: '#ffffff',
                    border: '1.5px solid #e2e8f0',
                    borderRadius: '16px',
                    padding: '1.35rem',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                    cursor: 'pointer',
                    transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.borderColor = '#ea580c';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = '#e2e8f0';
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <div>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: '0 0 2px' }}>
                        👤 {c.name}
                      </h3>
                      <div style={{ fontSize: '0.825rem', color: '#64748b' }}>
                        ✉️ {c.email}
                      </div>
                    </div>
                    <span style={{ background: '#eff6ff', color: '#1e40af', border: '1px solid #bfdbfe', fontSize: '0.75rem', fontWeight: 800, padding: '3px 10px', borderRadius: '20px' }}>
                      {c.totalBookings} {c.totalBookings === 1 ? 'Booking' : 'Bookings'}
                    </span>
                  </div>

                  <div style={{ fontSize: '0.85rem', color: '#475569', borderTop: '1px solid #f1f5f9', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>📞 {c.mobile}</div>
                    <div style={{ fontWeight: 800, color: '#ea580c' }}>
                      Total Spent: ₹{c.totalSpent}
                    </div>
                  </div>

                  <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '6px', textAlign: 'right' }}>
                    Latest: {new Date(c.latestBookingDate).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* VIEW 2: Customer Detailed Bookings Drill-Down */}
        {selectedCustomer && (
          detailLoading ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
              Loading bookings for {selectedCustomer.name}...
            </div>
          ) : customerBookings.length === 0 ? (
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '3rem', textAlign: 'center', color: '#64748b' }}>
              No bookings found for this customer.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {customerBookings.map((b) => (
                <div
                  key={b._id}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '16px',
                    padding: '1.25rem 1.5rem',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '0.75rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem' }}>
                    <div>
                      <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                        📍 {b.handoverStop?.placeName || 'N/A'} → 🏁 {b.collectionStop?.placeName || 'N/A'}
                      </div>
                      <div style={{ fontSize: '0.825rem', color: '#64748b', marginTop: '2px' }}>
                        Booking ID: #{b._id.toString().slice(-8)} | Date: {new Date(b.createdAt).toLocaleDateString()}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <span
                        style={{
                          padding: '4px 12px',
                          borderRadius: '20px',
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          background: b.status === 'delivered' ? '#dcfce7' : b.status === 'in_transit' ? '#dbeafe' : b.status === 'cancelled' ? '#fee2e2' : '#fef3c7',
                          color: b.status === 'delivered' ? '#166534' : b.status === 'in_transit' ? '#1e40af' : b.status === 'cancelled' ? '#991b1b' : '#92400e',
                        }}
                      >
                        {b.status?.replace(/_/g, ' ')}
                      </span>
                      <span style={{ fontSize: '1.15rem', fontWeight: 900, color: '#ea580c' }}>
                        ₹{b.fare}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', fontSize: '0.825rem', color: '#475569' }}>
                    <div>
                      🏢 <strong>Operator:</strong> {b.bus?.operator?.name || 'N/A'}
                    </div>
                    <div>
                      🚌 <strong>Bus #:</strong> {b.bus?.busNumber || 'N/A'}
                    </div>
                    <div>
                      👤 <strong>Receiver:</strong> {b.receiverName} ({b.receiverMobile})
                    </div>
                    <div>
                      🔑 <strong>Delivery OTP:</strong> {b.otp || 'N/A'}
                    </div>
                    <div>
                      💳 <strong>Payment:</strong> {b.paymentStatus === 'paid' ? 'PAID' : 'PENDING'} ({b.paymentMethod?.toUpperCase() || 'PENDING'})
                    </div>
                    <div>
                      📦 <strong>Parcel Weight:</strong> {b.parcelWeight ? `${b.parcelWeight} kg` : 'N/A'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </main>
    </div>
  );
}
