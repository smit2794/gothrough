import { useState, useEffect } from 'react';
import DriverHeader from './DriverHeader';
import api from '../../api/axios';

export default function DriverJoinOperator() {
  const [currentOperator, setCurrentOperator] = useState(null);
  const [request, setRequest] = useState(null);
  const [operators, setOperators] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [submittingId, setSubmittingId] = useState(null);
  const [leaving, setLeaving] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      const [reqRes, opRes] = await Promise.all([
        api.get('/join-request/my-request'),
        api.get('/join-request/operators'),
      ]);
      setCurrentOperator(reqRes.data.currentOperator || null);
      setRequest(reqRes.data.request || null);
      setOperators(opRes.data.operators || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load operator information');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleLeaveOperator = async () => {
    if (!window.confirm(`Are you sure you want to leave ${currentOperator?.name}'s company fleet?`)) {
      return;
    }

    try {
      setLeaving(true);
      setActionMsg('');
      setError('');
      const res = await api.patch('/user/leave-operator');
      setActionMsg(`✅ ${res.data.message}`);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to leave operator company');
    } finally {
      setLeaving(false);
    }
  };

  const handleSendRequest = async (operatorId, operatorName) => {
    try {
      setSubmittingId(operatorId);
      setActionMsg('');
      setError('');
      const res = await api.post('/join-request/create', { operatorId });
      setActionMsg(`✅ ${res.data.message}`);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send join request');
    } finally {
      setSubmittingId(null);
    }
  };

  const filteredOperators = operators.filter(
    (op) =>
      op.name?.toLowerCase().includes(search.toLowerCase()) ||
      op.email?.toLowerCase().includes(search.toLowerCase()) ||
      op.mobile?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <DriverHeader />

      <main style={{ maxWidth: '900px', margin: '0 auto', padding: '2rem 1rem 3rem' }}>
        <div style={{ marginBottom: '1.75rem' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0f172a', margin: '0 0 4px', letterSpacing: '-0.02em' }}>
            Join Transport Company Fleet 🚌
          </h1>
          <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>
            Connect your driver account with a verified bus operator to begin receiving bus assignments.
          </p>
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
            Loading operator directory...
          </div>
        ) : currentOperator ? (
          /* STATE 1: Already associated with an operator */
          <div
            style={{
              background: '#ffffff',
              border: '2px solid #22c55e',
              borderRadius: '16px',
              padding: '2rem',
              boxShadow: '0 4px 12px rgba(34, 197, 94, 0.08)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '2rem' }}>🎉</span>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0f172a', margin: 0 }}>
                    You are part of {currentOperator.name}'s fleet!
                  </h2>
                  <div style={{ fontSize: '0.85rem', color: '#16a34a', fontWeight: 700, marginTop: '2px' }}>
                    Active Team Member
                  </div>
                </div>
              </div>

              <button
                onClick={handleLeaveOperator}
                disabled={leaving}
                style={{
                  padding: '9px 18px',
                  background: '#fef2f2',
                  color: '#dc2626',
                  border: '1px solid #fca5a5',
                  borderRadius: '10px',
                  fontSize: '0.875rem',
                  fontWeight: 800,
                  cursor: leaving ? 'not-allowed' : 'pointer',
                  opacity: leaving ? 0.6 : 1,
                }}
              >
                {leaving ? 'Leaving...' : 'Leave Operator Company'}
              </button>
            </div>

            <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e2e8f0', fontSize: '0.9rem', color: '#334155', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div>🏢 <strong>Company:</strong> {currentOperator.name}</div>
              <div>📧 <strong>Contact Email:</strong> {currentOperator.email}</div>
              <div>📞 <strong>Support Phone:</strong> {currentOperator.mobile}</div>
            </div>
          </div>
        ) : request && request.status === 'pending' ? (
          /* STATE 2: Request sent and pending response */
          <div
            style={{
              background: '#ffffff',
              border: '2px solid #3b82f6',
              borderRadius: '16px',
              padding: '2rem',
              boxShadow: '0 4px 12px rgba(59, 130, 246, 0.08)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '1rem' }}>
              <span style={{ fontSize: '2rem' }}>⏳</span>
              <div>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 900, color: '#0f172a', margin: 0 }}>
                  Join Request Sent to {request.operator?.name}
                </h2>
                <div style={{ fontSize: '0.85rem', color: '#2563eb', fontWeight: 700, marginTop: '2px' }}>
                  Awaiting Operator Response
                </div>
              </div>
            </div>

            <p style={{ fontSize: '0.875rem', color: '#64748b', margin: '0 0 1rem' }}>
              Your join request was submitted on {new Date(request.createdAt).toLocaleDateString()}. The operator has been notified and will review your application shortly.
            </p>

            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '1rem', fontSize: '0.85rem', color: '#1e40af' }}>
              ℹ️ Drivers can only maintain one active pending join request at a time.
            </div>
          </div>
        ) : (
          /* STATE 3: No active request / Previous rejected -> Browse & Apply */
          <div>
            {request && request.status === 'rejected' && (
              <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', padding: '1rem 1.25rem', borderRadius: '12px', marginBottom: '1.5rem' }}>
                <div style={{ fontWeight: 800, fontSize: '0.95rem', marginBottom: '2px' }}>
                  ❌ Previous Join Request Declined
                </div>
                <div style={{ fontSize: '0.85rem' }}>
                  Your join request to {request.operator?.name} was not accepted. You may browse other companies below and submit a new request.
                </div>
              </div>
            )}

            {/* Search Bar */}
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.25rem', marginBottom: '1.5rem' }}>
              <input
                type="text"
                placeholder="🔍 Search verified transport companies by name or email..."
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

            {/* Operators Directory List */}
            {filteredOperators.length === 0 ? (
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '3rem', textAlign: 'center', color: '#64748b' }}>
                No approved transport companies available matching your search.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {filteredOperators.map((op) => (
                  <div
                    key={op._id}
                    style={{
                      background: '#ffffff',
                      border: '1.5px solid #e2e8f0',
                      borderRadius: '16px',
                      padding: '1.25rem 1.5rem',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                      display: 'flex',
                      justify: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '1rem',
                    }}
                  >
                    <div>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', margin: '0 0 4px' }}>
                        🏢 {op.name}
                      </h3>
                      <div style={{ fontSize: '0.85rem', color: '#64748b', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                        <span>✉️ {op.email}</span>
                        <span>📞 {op.mobile}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleSendRequest(op._id, op.name)}
                      disabled={submittingId === op._id}
                      style={{
                        padding: '9px 20px',
                        background: '#0f172a',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '10px',
                        fontSize: '0.875rem',
                        fontWeight: 800,
                        cursor: submittingId === op._id ? 'not-allowed' : 'pointer',
                        opacity: submittingId === op._id ? 0.6 : 1,
                      }}
                    >
                      {submittingId === op._id ? 'Sending...' : 'Send Join Request →'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
