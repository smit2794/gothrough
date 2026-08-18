import { useState, useEffect } from 'react';
import AdminHeader from './AdminHeader';
import api from '../../api/axios';
import { formatOperatorDisplayName } from '../../utils/formatOperatorName';

export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [operatorCompanies, setOperatorCompanies] = useState([]);
  const [expandedCompanyMap, setExpandedCompanyMap] = useState({});

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [processingId, setProcessingId] = useState(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/admin/users', {
        params: { search, role: roleFilter },
      });

      const allUsers = res.data.users || [];
      setUsers(allUsers);
      setCustomers(res.data.customers || allUsers.filter((u) => u.role === 'customer'));
      setDrivers(res.data.drivers || allUsers.filter((u) => u.role === 'driver'));
      setOperatorCompanies(res.data.operatorCompanies || []);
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

      // Update state across all structures
      const updateList = (list) =>
        list.map((u) => (u._id === userId ? { ...u, isSuspended: !currentSuspended } : u));

      setUsers((prev) => updateList(prev));
      setCustomers((prev) => updateList(prev));
      setDrivers((prev) => updateList(prev));
      setOperatorCompanies((prev) =>
        prev.map((c) => ({
          parent: c.parent._id === userId ? { ...c.parent, isSuspended: !currentSuspended } : c.parent,
          branches: updateList(c.branches),
        }))
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user suspension status');
    } finally {
      setProcessingId(null);
    }
  };

  const toggleExpandCompany = (companyId) => {
    setExpandedCompanyMap((prev) => ({
      ...prev,
      [companyId]: !prev[companyId],
    }));
  };

  const renderSingleUserRow = (u, isBranch = false) => (
    <div
      key={u._id}
      style={{
        background: u.isSuspended ? '#fef2f2' : isBranch ? '#f8fafc' : '#ffffff',
        border: `1.5px solid ${u.isSuspended ? '#fca5a5' : isBranch ? '#cbd5e1' : '#e2e8f0'}`,
        borderRadius: '14px',
        padding: '1rem 1.25rem',
        boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
        display: 'flex',
        justify: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
      }}
    >
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: u.isSuspended ? '#991b1b' : '#0f172a', margin: 0 }}>
            {isBranch ? formatOperatorDisplayName(u) : u.name}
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
            {isBranch ? 'Branch Account' : u.role}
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
            {isBranch ? 'Verify: Approved (Inherited)' : `Verify: ${u.verificationStatus || 'approved'}`}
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
          {u.mobile && <span>📞 {u.mobile}</span>}
          {u.createdAt && (
            <span>📅 Joined: {new Date(u.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
          )}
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
  );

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
              Search across all platform users, filter by role, and inspect company/branch operator hierarchies.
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

        {/* Users List */}
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            Loading platform users...
          </div>
        ) : users.length === 0 ? (
          <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            No users matched your search criteria.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* OPERATOR COMPANIES SECTION */}
            {(roleFilter === '' || roleFilter === 'operator') && operatorCompanies.length > 0 && (
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase', color: '#475569', marginBottom: '0.75rem', letterSpacing: '0.04em' }}>
                  🏢 Operator Transport Companies ({operatorCompanies.length})
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {operatorCompanies.map((company) => {
                    const p = company.parent;
                    const branches = company.branches || [];
                    const isExpanded = expandedCompanyMap[p._id];

                    return (
                      <div
                        key={p._id}
                        style={{
                          background: p.isSuspended ? '#fef2f2' : '#ffffff',
                          border: `1.5px solid ${p.isSuspended ? '#fca5a5' : '#e2e8f0'}`,
                          borderRadius: '16px',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                          overflow: 'hidden',
                        }}
                      >
                        {/* Company Card Header */}
                        <div
                          onClick={() => branches.length > 0 && toggleExpandCompany(p._id)}
                          style={{
                            padding: '1.25rem 1.5rem',
                            display: 'flex',
                            justify: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '1rem',
                            cursor: branches.length > 0 ? 'pointer' : 'default',
                            userSelect: 'none',
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                              <h2 style={{ fontSize: '1.2rem', fontWeight: 900, color: p.isSuspended ? '#991b1b' : '#0f172a', margin: 0 }}>
                                🏢 {p.name}
                              </h2>

                              <span
                                style={{
                                  background: '#eff6ff',
                                  color: '#1e40af',
                                  border: '1px solid #bfdbfe',
                                  fontSize: '0.725rem',
                                  fontWeight: 800,
                                  padding: '2px 9px',
                                  borderRadius: '20px',
                                  textTransform: 'uppercase',
                                }}
                              >
                                {branches.length > 0 ? 'Parent Company' : 'Standalone Operator'}
                              </span>

                              {/* Verification Badge */}
                              <span
                                style={{
                                  background: p.verificationStatus === 'approved' ? '#dcfce7' : p.verificationStatus === 'rejected' ? '#fee2e2' : '#fffbeb',
                                  color: p.verificationStatus === 'approved' ? '#15803d' : p.verificationStatus === 'rejected' ? '#b91c1c' : '#b45309',
                                  fontSize: '0.725rem',
                                  fontWeight: 700,
                                  padding: '2px 8px',
                                  borderRadius: '12px',
                                  textTransform: 'capitalize',
                                }}
                              >
                                Verify: {p.verificationStatus || 'approved'}
                              </span>

                              {/* Suspension Badge */}
                              {p.isSuspended && (
                                <span style={{ background: '#dc2626', color: '#ffffff', fontSize: '0.725rem', fontWeight: 800, padding: '2px 8px', borderRadius: '12px' }}>
                                  SUSPENDED
                                </span>
                              )}

                              {/* Branch count badge */}
                              {branches.length > 0 && (
                                <span style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d', fontSize: '0.725rem', fontWeight: 800, padding: '2px 9px', borderRadius: '12px' }}>
                                  {branches.length} {branches.length === 1 ? 'Branch' : 'Branches'}
                                </span>
                              )}
                            </div>

                            <div style={{ fontSize: '0.85rem', color: '#64748b', display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '4px' }}>
                              <span>📧 {p.email}</span>
                              {p.mobile && <span>📞 {p.mobile}</span>}
                              {p.createdAt && (
                                <span>📅 Joined: {new Date(p.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                              )}
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleSuspend(p._id, p.isSuspended);
                              }}
                              disabled={processingId === p._id}
                              style={{
                                padding: '7px 16px',
                                background: p.isSuspended ? '#16a34a' : '#dc2626',
                                color: '#ffffff',
                                border: 'none',
                                borderRadius: '8px',
                                fontSize: '0.8125rem',
                                fontWeight: 800,
                                cursor: processingId === p._id ? 'not-allowed' : 'pointer',
                                opacity: processingId === p._id ? 0.6 : 1,
                              }}
                            >
                              {p.isSuspended ? '✓ Unsuspend Company' : '🚫 Suspend Company'}
                            </button>

                            {branches.length > 0 && (
                              <span style={{ fontSize: '1rem', color: '#64748b', fontWeight: 800 }}>
                                {isExpanded ? '▲' : '▼'}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Nested Branches List */}
                        {branches.length > 0 && (isExpanded || search.trim() !== '') && (
                          <div style={{ padding: '0 1.5rem 1.25rem', background: '#f8fafc', borderTop: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b', marginTop: '1rem' }}>
                              Company Branches ({branches.length}):
                            </div>
                            {branches.map((b) => renderSingleUserRow(b, true))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* DRIVERS SECTION */}
            {(roleFilter === '' || roleFilter === 'driver') && drivers.length > 0 && (
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase', color: '#475569', marginBottom: '0.75rem', letterSpacing: '0.04em' }}>
                  👨‍✈️ Registered Drivers ({drivers.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {drivers.map((d) => renderSingleUserRow(d, false))}
                </div>
              </div>
            )}

            {/* CUSTOMERS SECTION */}
            {(roleFilter === '' || roleFilter === 'customer') && customers.length > 0 && (
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, textTransform: 'uppercase', color: '#475569', marginBottom: '0.75rem', letterSpacing: '0.04em' }}>
                  👤 Registered Customers ({customers.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {customers.map((c) => renderSingleUserRow(c, false))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
