import { useState, useEffect } from 'react';
import AdminHeader from './AdminHeader';
import api from '../../api/axios';

export default function VerifyUsers() {
  const [pendingUsers, setPendingUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [processingId, setProcessingId] = useState(null);

  const fetchPendingUsers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/pending-users');
      setPendingUsers(res.data.pendingUsers || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load pending users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingUsers();
  }, []);

  const handleDecision = async (userId, decision) => {
    try {
      setProcessingId(userId);
      setActionMessage('');
      const res = await api.patch(`/admin/users/${userId}/verify`, { decision });
      setActionMessage(`✅ ${res.data.message}`);
      setPendingUsers((prev) => prev.filter((u) => u._id !== userId));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to process verification decision');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <AdminHeader />

      <main style={{ maxWidth: '1100px', margin: '0 auto', padding: '1.75rem 1rem 3rem' }}>
        <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0f172a', margin: '0 0 4px', letterSpacing: '-0.02em' }}>
              Pending Operator Approvals
            </h1>
            <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>
              Review and verify newly registered Operator company accounts before granting bus management access.
            </p>
          </div>
          <button
            onClick={fetchPendingUsers}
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

        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            Loading pending operator verifications...
          </div>
        ) : pendingUsers.length === 0 ? (
          <div
            style={{
              background: '#ffffff',
              border: '2px dashed #cbd5e1',
              borderRadius: '16px',
              padding: '3.5rem 1.5rem',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>🎉</div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '0 0 6px' }}>
              Verification Queue Empty!
            </h3>
            <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>
              All Operator registrations have been verified.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {pendingUsers.map((user) => (
              <div
                key={user._id}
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
                      {user.name}
                    </h3>
                    <span
                      style={{
                        background: user.role === 'operator' ? '#eff6ff' : '#faf5ff',
                        color: user.role === 'operator' ? '#1d4ed8' : '#7c3aed',
                        border: `1px solid ${user.role === 'operator' ? '#bfdbfe' : '#e9d5ff'}`,
                        fontSize: '0.75rem',
                        fontWeight: 800,
                        padding: '2px 10px',
                        borderRadius: '20px',
                        textTransform: 'uppercase',
                      }}
                    >
                      {user.role}
                    </span>
                    <span style={{ background: '#fffbeb', color: '#b45309', border: '1px solid #fde68a', fontSize: '0.75rem', fontWeight: 800, padding: '2px 10px', borderRadius: '20px' }}>
                      Pending Approval
                    </span>
                  </div>

                  <div style={{ fontSize: '0.875rem', color: '#475569', display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '6px' }}>
                    <span>📧 <strong>Email:</strong> {user.email}</span>
                    <span>📞 <strong>Mobile:</strong> {user.mobile}</span>
                    <span>📅 <strong>Registered:</strong> {new Date(user.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button
                    onClick={() => handleDecision(user._id, 'approved')}
                    disabled={processingId === user._id}
                    style={{
                      padding: '8px 18px',
                      background: '#16a34a',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '10px',
                      fontSize: '0.875rem',
                      fontWeight: 800,
                      cursor: processingId === user._id ? 'not-allowed' : 'pointer',
                      opacity: processingId === user._id ? 0.6 : 1,
                    }}
                  >
                    ✓ Approve Operator
                  </button>
                  <button
                    onClick={() => handleDecision(user._id, 'rejected')}
                    disabled={processingId === user._id}
                    style={{
                      padding: '8px 18px',
                      background: '#dc2626',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '10px',
                      fontSize: '0.875rem',
                      fontWeight: 800,
                      cursor: processingId === user._id ? 'not-allowed' : 'pointer',
                      opacity: processingId === user._id ? 0.6 : 1,
                    }}
                  >
                    ✕ Reject Operator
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
