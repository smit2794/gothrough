import { useState, useEffect } from 'react';
import AdminHeader from './AdminHeader';
import api from '../../api/axios';

export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [processingId, setProcessingId] = useState(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/users', {
        params: { search, role: roleFilter },
      });
      setUsers(res.data.users || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchUsers();
    }, 300);
    return () => clearTimeout(delayDebounce);
  }, [search, roleFilter]);

  const handleToggleSuspend = async (userId, currentSuspended) => {
    try {
      setProcessingId(userId);
      setActionMessage('');
      const res = await api.patch(`/admin/users/${userId}/suspend`, {
        isSuspended: !currentSuspended,
      });
      setActionMessage(`✅ ${res.data.message}`);
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, isSuspended: !currentSuspended } : u))
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user suspension status');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <AdminHeader />

      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '1.75rem 1rem 3rem' }}>
        <div style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0f172a', margin: '0 0 4px', letterSpacing: '-0.02em' }}>
              Platform User Directory & Access Control
            </h1>
            <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>
              Search across all platform users, filter by role, and manage account suspensions.
            </p>
          </div>
          <button
            onClick={fetchUsers}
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
            🔄 Refresh Users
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

        {/* Filter & Search Toolbar */}
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.25rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          {/* Search Box */}
          <input
            type="text"
            placeholder="🔍 Search name, email, or mobile..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: '1',
              minWidth: '260px',
              padding: '10px 14px',
              border: '1.5px solid #cbd5e1',
              borderRadius: '10px',
              fontSize: '0.9rem',
              outline: 'none',
            }}
          />

          {/* Role Filter Pills */}
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {[
              { label: 'All Roles', value: '' },
              { label: 'Customers', value: 'customer' },
              { label: 'Drivers', value: 'driver' },
              { label: 'Operators', value: 'operator' },
            ].map((tab) => (
              <button
                key={tab.value}
                onClick={() => setRoleFilter(tab.value)}
                style={{
                  padding: '7px 14px',
                  borderRadius: '20px',
                  border: '1px solid',
                  borderColor: roleFilter === tab.value ? '#0f172a' : '#cbd5e1',
                  background: roleFilter === tab.value ? '#0f172a' : '#ffffff',
                  color: roleFilter === tab.value ? '#ffffff' : '#334155',
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Users Table / Card List */}
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            Loading platform users...
          </div>
        ) : users.length === 0 ? (
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            No users matched your search criteria.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            {users.map((u) => (
              <div
                key={u._id}
                style={{
                  background: u.isSuspended ? '#fef2f2' : '#ffffff',
                  border: `1.5px solid ${u.isSuspended ? '#fca5a5' : '#e2e8f0'}`,
                  borderRadius: '14px',
                  padding: '1.125rem 1.35rem',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                  display: 'flex',
                  justify: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: u.isSuspended ? '#991b1b' : '#0f172a', margin: 0 }}>
                      {u.name}
                    </h3>
                    <span
                      style={{
                        background: u.role === 'customer' ? '#f0fdf4' : u.role === 'operator' ? '#eff6ff' : '#faf5ff',
                        color: u.role === 'customer' ? '#166534' : u.role === 'operator' ? '#1e40af' : '#6b21a8',
                        border: `1px solid ${u.role === 'customer' ? '#bbf7d0' : u.role === 'operator' ? '#bfdbfe' : '#e9d5ff'}`,
                        fontSize: '0.725rem',
                        fontWeight: 800,
                        padding: '2px 9px',
                        borderRadius: '20px',
                        textTransform: 'uppercase',
                      }}
                    >
                      {u.role}
                    </span>

                    {/* Verification Status Badge */}
                    <span
                      style={{
                        background: u.verificationStatus === 'approved' ? '#dcfce7' : u.verificationStatus === 'rejected' ? '#fee2e2' : '#fffbeb',
                        color: u.verificationStatus === 'approved' ? '#15803d' : u.verificationStatus === 'rejected' ? '#b91c1c' : '#b45309',
                        fontSize: '0.725rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '12px',
                        textTransform: 'capitalize',
                      }}
                    >
                      Verify: {u.verificationStatus || 'approved'}
                    </span>

                    {/* Suspension Badge */}
                    {u.isSuspended && (
                      <span style={{ background: '#dc2626', color: '#ffffff', fontSize: '0.725rem', fontWeight: 800, padding: '2px 8px', borderRadius: '12px' }}>
                        SUSPENDED
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: '0.85rem', color: '#64748b', display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '4px' }}>
                    <span>📧 {u.email}</span>
                    <span>📞 {u.mobile}</span>
                    <span>📅 Joined: {new Date(u.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button
                    onClick={() => handleToggleSuspend(u._id, u.isSuspended)}
                    disabled={processingId === u._id}
                    style={{
                      padding: '7px 16px',
                      background: u.isSuspended ? '#16a34a' : '#dc2626',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '0.8125rem',
                      fontWeight: 800,
                      cursor: processingId === u._id ? 'not-allowed' : 'pointer',
                      opacity: processingId === u._id ? 0.6 : 1,
                    }}
                  >
                    {u.isSuspended ? '✓ Unsuspend User' : '🚫 Suspend User'}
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
