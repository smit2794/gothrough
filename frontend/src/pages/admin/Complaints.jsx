import { useState, useEffect } from 'react';
import AdminHeader from './AdminHeader';
import api from '../../api/axios';

export default function AdminComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [responseTextMap, setResponseTextMap] = useState({});
  const [resolvingId, setResolvingId] = useState(null);

  const fetchComplaints = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/complaints', {
        params: { status: statusFilter },
      });
      setComplaints(res.data.complaints || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load complaints');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, [statusFilter]);

  const handleResolve = async (complaintId) => {
    const text = responseTextMap[complaintId];
    if (!text || !text.trim()) {
      alert('Please enter a response message for the customer.');
      return;
    }

    try {
      setResolvingId(complaintId);
      setActionMessage('');
      const res = await api.patch(`/admin/complaints/${complaintId}/resolve`, {
        adminResponse: text.trim(),
      });
      setActionMessage(`✅ ${res.data.message}`);
      setComplaints((prev) =>
        prev.map((c) =>
          c._id === complaintId
            ? { ...c, status: 'resolved', adminResponse: text.trim(), resolvedAt: new Date() }
            : c
        )
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resolve complaint');
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <AdminHeader />

      <main style={{ maxWidth: '1100px', margin: '0 auto', padding: '1.75rem 1rem 3rem' }}>
        <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0f172a', margin: '0 0 4px', letterSpacing: '-0.02em' }}>
              Customer Complaints & Resolution Desk
            </h1>
            <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>
              Review customer service complaints, respond to parcel issues, and maintain service quality.
            </p>
          </div>
          <button
            onClick={fetchComplaints}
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
            🔄 Refresh Complaints
          </button>
        </div>

        {actionMessage && (
          <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857', padding: '0.875rem 1rem', borderRadius: '12px', marginBottom: '1.25rem', fontWeight: 700, fontSize: '0.9rem' }}>
            {actionMessage}
          </div>
        )}

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', padding: '0.875rem 1rem', borderRadius: '12px', marginBottom: '1.25rem', fontWeight: 600 }}>
            ⚠️ {error}
          </div>
        )}

        {/* Status Filter Tabs */}
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1rem 1.25rem', marginBottom: '1.5rem', display: 'flex', gap: '8px' }}>
          {[
            { label: 'All Complaints', value: 'all' },
            { label: '💬 Open Complaints', value: 'open' },
            { label: '✓ Resolved Complaints', value: 'resolved' },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => setStatusFilter(tab.value)}
              style={{
                padding: '7px 16px',
                borderRadius: '20px',
                border: '1px solid',
                borderColor: statusFilter === tab.value ? '#0f172a' : '#cbd5e1',
                background: statusFilter === tab.value ? '#0f172a' : '#ffffff',
                color: statusFilter === tab.value ? '#ffffff' : '#334155',
                fontSize: '0.8125rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Complaints List */}
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            Loading complaints...
          </div>
        ) : complaints.length === 0 ? (
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            No complaints match the selected filter.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {complaints.map((comp) => (
              <div
                key={comp._id}
                style={{
                  background: comp.status === 'open' ? '#fffbeb' : '#ffffff',
                  border: `1.5px solid ${comp.status === 'open' ? '#fde68a' : '#e2e8f0'}`,
                  borderRadius: '16px',
                  padding: '1.5rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '0.875rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                        {comp.subject}
                      </h3>
                      <span
                        style={{
                          padding: '3px 10px',
                          borderRadius: '20px',
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          background: comp.status === 'resolved' ? '#dcfce7' : '#fef3c7',
                          color: comp.status === 'resolved' ? '#166534' : '#92400e',
                          border: `1px solid ${comp.status === 'resolved' ? '#bbf7d0' : '#fde68a'}`,
                        }}
                      >
                        {comp.status}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#475569' }}>
                      Customer: <strong>{comp.customer?.name || 'Unknown'}</strong> ({comp.customer?.email}) | 📞 {comp.customer?.mobile}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', fontSize: '0.825rem', color: '#64748b' }}>
                    {comp.relatedBookingId && (
                      <div>🔗 <strong>Booking:</strong> #{comp.relatedBookingId._id?.toString().slice(-6) || comp.relatedBookingId}</div>
                    )}
                    <div>📅 <strong>Submitted:</strong> {new Date(comp.createdAt).toLocaleString()}</div>
                  </div>
                </div>

                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.875rem 1rem', fontSize: '0.9rem', color: '#1e293b', marginBottom: '1rem', lineHeight: '1.5' }}>
                  💬 <strong>Complaint Details:</strong> {comp.description}
                </div>

                {comp.status === 'resolved' ? (
                  <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '10px', padding: '0.875rem 1rem', fontSize: '0.85rem', color: '#047857' }}>
                    🛡️ <strong>System Admin Response:</strong> {comp.adminResponse}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '0.5rem', borderTop: '1px dashed #cbd5e1' }}>
                    <label style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#334155' }}>
                      ✍️ Official Admin Response to Customer:
                    </label>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        placeholder="Write official response/resolution for customer..."
                        value={responseTextMap[comp._id] || ''}
                        onChange={(e) => setResponseTextMap({ ...responseTextMap, [comp._id]: e.target.value })}
                        style={{
                          flex: '1',
                          minWidth: '260px',
                          padding: '8px 12px',
                          border: '1.5px solid #cbd5e1',
                          borderRadius: '8px',
                          fontSize: '0.875rem',
                          outline: 'none',
                        }}
                      />
                      <button
                        onClick={() => handleResolve(comp._id)}
                        disabled={resolvingId === comp._id}
                        style={{
                          padding: '8px 18px',
                          background: '#ea580c',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '8px',
                          fontSize: '0.8125rem',
                          fontWeight: 800,
                          cursor: resolvingId === comp._id ? 'not-allowed' : 'pointer',
                          opacity: resolvingId === comp._id ? 0.6 : 1,
                        }}
                      >
                        {resolvingId === comp._id ? 'Submitting...' : '✓ Send Response & Resolve'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
