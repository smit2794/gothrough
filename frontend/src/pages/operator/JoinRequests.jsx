import { useState, useEffect } from 'react';
import OperatorHeader from './OperatorHeader';
import api from '../../api/axios';

export default function OperatorJoinRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [processingId, setProcessingId] = useState(null);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/join-request/incoming');
      setRequests(res.data.requests || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load join requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleRespond = async (requestId, decision) => {
    try {
      setProcessingId(requestId);
      setActionMsg('');
      setError('');
      const res = await api.patch(`/join-request/${requestId}/respond`, { decision });
      setActionMsg(`✅ ${res.data.message}`);
      setRequests((prev) => prev.filter((r) => r._id !== requestId));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to process request response');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <OperatorHeader />

      <main style={{ maxWidth: '900px', margin: '0 auto', padding: '2rem 1rem 3rem' }}>
        <div style={{ marginBottom: '1.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0f172a', margin: '0 0 4px', letterSpacing: '-0.02em' }}>
              Driver Join Applications 👨‍✈️
            </h1>
            <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>
              Review and manage incoming driver requests to join your company fleet.
            </p>
          </div>

          <button
            onClick={fetchRequests}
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
        </div>

        {actionMsg && (
          <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857', padding: '0.875rem 1rem', borderRadius: '12px', marginBottom: '1.25rem', fontWeight: 700, fontSize: '0.9rem' }}>
            {actionMsg}
          </div>
        )}

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', padding: '0.875rem 1rem', borderRadius: '12px', marginBottom: '1.25rem', fontWeight: 600, fontSize: '0.9rem' }}>
            ⚠️ {error}
          </div>
        )}

        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            Loading incoming join requests...
          </div>
        ) : requests.length === 0 ? (
          <div
            style={{
              background: '#ffffff',
              border: '2px dashed #cbd5e1',
              borderRadius: '16px',
              padding: '3.5rem 1.5rem',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>👨‍✈️📬</div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '0 0 6px' }}>
              No Pending Join Requests
            </h3>
            <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>
              All incoming driver join requests have been processed.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {requests.map((req) => (
              <div
                key={req._id}
                style={{
                  background: '#ffffff',
                  border: '1.5px solid #e2e8f0',
                  borderRadius: '16px',
                  padding: '1.25rem 1.5rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                  display: 'flex',
                  justify: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                      👨‍✈️ {req.driver?.name || 'Driver'}
                    </h3>
                    <span style={{ background: '#fffbeb', color: '#b45309', border: '1px solid #fde68a', fontSize: '0.75rem', fontWeight: 800, padding: '2px 10px', borderRadius: '20px' }}>
                      Pending Request
                    </span>
                  </div>

                  <div style={{ fontSize: '0.85rem', color: '#475569', display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '6px' }}>
                    <span>📧 <strong>Email:</strong> {req.driver?.email}</span>
                    <span>📞 <strong>Mobile:</strong> {req.driver?.mobile}</span>
                    <span>📅 <strong>Applied:</strong> {new Date(req.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button
                    onClick={() => handleRespond(req._id, 'approved')}
                    disabled={processingId === req._id}
                    style={{
                      padding: '8px 18px',
                      background: '#16a34a',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '10px',
                      fontSize: '0.875rem',
                      fontWeight: 800,
                      cursor: processingId === req._id ? 'not-allowed' : 'pointer',
                      opacity: processingId === req._id ? 0.6 : 1,
                    }}
                  >
                    ✓ Approve Driver
                  </button>
                  <button
                    onClick={() => handleRespond(req._id, 'rejected')}
                    disabled={processingId === req._id}
                    style={{
                      padding: '8px 18px',
                      background: '#dc2626',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '10px',
                      fontSize: '0.875rem',
                      fontWeight: 800,
                      cursor: processingId === req._id ? 'not-allowed' : 'pointer',
                      opacity: processingId === req._id ? 0.6 : 1,
                    }}
                  >
                    ✕ Reject Request
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
