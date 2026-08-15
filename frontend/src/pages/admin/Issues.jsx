import { useState, useEffect } from 'react';
import AdminHeader from './AdminHeader';
import api from '../../api/axios';

export default function AdminIssues() {
  const [issues, setIssues] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [responseTextMap, setResponseTextMap] = useState({});
  const [resolvingId, setResolvingId] = useState(null);

  const fetchIssues = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/issues', {
        params: { status: statusFilter },
      });
      setIssues(res.data.issues || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load system issues');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIssues();
  }, [statusFilter]);

  const handleResolveIssue = async (issueId) => {
    const text = responseTextMap[issueId];
    if (!text || !text.trim()) {
      alert('Please enter a resolution response message.');
      return;
    }

    try {
      setResolvingId(issueId);
      setActionMessage('');
      const res = await api.patch(`/admin/issues/${issueId}/resolve`, {
        responseText: text.trim(),
      });
      setActionMessage(`✅ ${res.data.message}`);
      setIssues((prev) =>
        prev.map((i) =>
          i._id === issueId
            ? { ...i, status: 'resolved', operatorResponse: `[Admin Resolved]: ${text.trim()}`, resolvedAt: new Date() }
            : i
        )
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resolve issue');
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
              Platform-Wide Issue Resolution Hub
            </h1>
            <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>
              Inspect and resolve operational breakdowns, delays, and driver-reported incidents network-wide.
            </p>
          </div>
          <button
            onClick={fetchIssues}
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
            🔄 Refresh Issues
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

        {/* Status Filter Pills */}
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1rem 1.25rem', marginBottom: '1.5rem', display: 'flex', gap: '8px' }}>
          {[
            { label: 'All Issues', value: 'all' },
            { label: '⚠️ Open Issues', value: 'open' },
            { label: '✓ Resolved Issues', value: 'resolved' },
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

        {/* Issues List */}
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            Loading platform issues...
          </div>
        ) : issues.length === 0 ? (
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            No issues match the selected filter.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {issues.map((issue) => (
              <div
                key={issue._id}
                style={{
                  background: issue.status === 'open' ? '#fffbeb' : '#ffffff',
                  border: `1.5px solid ${issue.status === 'open' ? '#fde68a' : '#e2e8f0'}`,
                  borderRadius: '16px',
                  padding: '1.5rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '0.875rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span style={{ background: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5', fontSize: '0.75rem', fontWeight: 800, padding: '2px 10px', borderRadius: '20px', textTransform: 'uppercase' }}>
                        {issue.category?.replace(/_/g, ' ')}
                      </span>
                      <span style={{ background: issue.status === 'open' ? '#fef3c7' : '#dcfce7', color: issue.status === 'open' ? '#92400e' : '#166534', border: `1px solid ${issue.status === 'open' ? '#fde68a' : '#bbf7d0'}`, fontSize: '0.75rem', fontWeight: 800, padding: '2px 10px', borderRadius: '20px', textTransform: 'uppercase' }}>
                        {issue.status}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#475569', marginTop: '4px' }}>
                      Reporter: <strong>{issue.reportedBy?.name || 'Unknown'}</strong> ({issue.reportedBy?.role}) | 📞 {issue.reportedBy?.mobile}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', fontSize: '0.825rem', color: '#64748b' }}>
                    <div>🚌 <strong>Bus #:</strong> {issue.bus?.busNumber || 'N/A'}</div>
                    <div>🏢 <strong>Operator:</strong> {issue.bus?.operator?.name || 'N/A'}</div>
                    <div style={{ marginTop: '2px' }}>📅 <strong>Reported:</strong> {new Date(issue.createdAt).toLocaleString()}</div>
                  </div>
                </div>

                {/* Description */}
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.875rem 1rem', fontSize: '0.9rem', color: '#1e293b', marginBottom: '1rem', lineHeight: '1.5' }}>
                  💬 <strong>Description:</strong> {issue.description}
                </div>

                {/* Resolution Status or Inline Form */}
                {issue.status === 'resolved' ? (
                  <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '10px', padding: '0.875rem 1rem', fontSize: '0.85rem', color: '#047857' }}>
                    ✅ <strong>Resolution Note:</strong> {issue.operatorResponse}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '0.5rem', borderTop: '1px dashed #cbd5e1' }}>
                    <label style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#334155' }}>
                      ✍️ Admin Resolution Response:
                    </label>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        placeholder="Type resolution instructions or resolution note..."
                        value={responseTextMap[issue._id] || ''}
                        onChange={(e) => setResponseTextMap({ ...responseTextMap, [issue._id]: e.target.value })}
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
                        onClick={() => handleResolveIssue(issue._id)}
                        disabled={resolvingId === issue._id}
                        style={{
                          padding: '8px 18px',
                          background: '#ea580c',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '8px',
                          fontSize: '0.8125rem',
                          fontWeight: 800,
                          cursor: resolvingId === issue._id ? 'not-allowed' : 'pointer',
                          opacity: resolvingId === issue._id ? 0.6 : 1,
                        }}
                      >
                        {resolvingId === issue._id ? 'Resolving...' : '✓ Resolve Issue'}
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
