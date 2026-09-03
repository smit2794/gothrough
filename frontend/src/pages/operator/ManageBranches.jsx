import { useState, useEffect, Fragment } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import OperatorHeader from './OperatorHeader';

export default function ManageBranches() {
  const { user } = useAuth();
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isBranchAccount, setIsBranchAccount] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // New Branch Form state
  const [formData, setFormData] = useState({
    branchName: '',
    email: '',
    mobile: '',
    password: '',
    shopAddress: '',
    contactPersonName: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Per-branch shop edit state
  const [editShopMap, setEditShopMap] = useState({});
  const [shopSavingMap, setShopSavingMap] = useState({});
  const [shopFeedbackMap, setShopFeedbackMap] = useState({});

  const fetchBranches = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/user/my-branches');
      setBranches(res.data.branches || []);
      setIsBranchAccount(res.data.isBranch || false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch branch accounts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBranches();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCreateBranch = async (e) => {
    e.preventDefault();
    setFormError('');
    setSuccess('');

    if (!formData.branchName.trim() || !formData.email.trim() || !formData.mobile.trim() || !formData.password.trim()) {
      setFormError('Please fill in all fields.');
      return;
    }

    if (!/^\d{10}$/.test(formData.mobile.trim())) {
      setFormError('Mobile number must be a valid 10-digit number.');
      return;
    }

    if (formData.password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/user/create-branch', {
        branchName: formData.branchName.trim(),
        email: formData.email.trim(),
        mobile: formData.mobile.trim(),
        password: formData.password,
        shopAddress: formData.shopAddress.trim() || undefined,
        contactPersonName: formData.contactPersonName.trim() || undefined,
      });

      setSuccess(`Branch "${res.data.branch.name}" created successfully!`);
      setFormData({ branchName: '', email: '', mobile: '', password: '', shopAddress: '', contactPersonName: '' });
      fetchBranches();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create branch account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveBranch = async (branchId, branchName) => {
    if (!window.confirm(`Are you sure you want to remove branch "${branchName}"? This action cannot be undone.`)) {
      return;
    }

    setError('');
    setSuccess('');
    try {
      await api.delete(`/user/branch/${branchId}`);
      setSuccess(`Branch "${branchName}" removed successfully.`);
      fetchBranches();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove branch.');
    }
  };

  const handleToggleEditShop = (branchId, branch) => {
    setEditShopMap((prev) => {
      if (prev[branchId]) {
        const next = { ...prev };
        delete next[branchId];
        return next;
      }
      return {
        ...prev,
        [branchId]: {
          shopAddress: branch.shopAddress || '',
          contactPersonName: branch.contactPersonName || '',
        },
      };
    });
    setShopFeedbackMap((prev) => ({ ...prev, [branchId]: null }));
  };

  const handleSaveShopDetails = async (branchId, branchName) => {
    const data = editShopMap[branchId];
    if (!data) return;
    setShopSavingMap((prev) => ({ ...prev, [branchId]: true }));
    setShopFeedbackMap((prev) => ({ ...prev, [branchId]: null }));
    try {
      await api.patch(`/user/branch/${branchId}/shop-details`, {
        shopAddress: data.shopAddress,
        contactPersonName: data.contactPersonName,
      });
      setShopFeedbackMap((prev) => ({ ...prev, [branchId]: { type: 'success', message: 'Hub details saved!' } }));
      // Update the branch in local state immediately
      setBranches((prev) =>
        prev.map((b) =>
          b._id === branchId
            ? { ...b, shopAddress: data.shopAddress || null, contactPersonName: data.contactPersonName || null }
            : b
        )
      );
    } catch (err) {
      setShopFeedbackMap((prev) => ({ ...prev, [branchId]: { type: 'error', message: err.response?.data?.message || 'Failed to save hub details.' } }));
    } finally {
      setShopSavingMap((prev) => ({ ...prev, [branchId]: false }));
    }
  };

  return (
    <div>
      <OperatorHeader />

      <div style={{ maxWidth: '900px', margin: '30px auto', padding: '0 1rem' }}>
        <div style={{ marginBottom: '20px' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#111827', margin: 0 }}>
            Manage Company Branches 🏢
          </h1>
          <p style={{ color: '#6b7280', fontSize: '0.9375rem', marginTop: '4px' }}>
            Create and manage branch accounts operating under your transport company umbrella.
          </p>
        </div>

        {/* Notice for Branch Accounts */}
        {(user?.parentOperator || isBranchAccount) ? (
          <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '24px', textAlign: 'center' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>ℹ️</div>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#1e40af', margin: '0 0 8px 0' }}>
              Branch Account View
            </h2>
            <p style={{ color: '#3b82f6', fontSize: '0.925rem', margin: 0 }}>
              Branch accounts operate under a parent company umbrella and cannot manage sub-branches. Only your top-level company parent account can add or remove branches.
            </p>
          </div>
        ) : (
          <div>
            {/* Global Error/Success Messages */}
            {error && (
              <div style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', borderRadius: '8px', padding: '12px 16px', marginBottom: '20px', fontWeight: 600 }}>
                ⚠️ {error}
              </div>
            )}
            {success && (
              <div style={{ background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '12px 16px', marginBottom: '20px', fontWeight: 600 }}>
                ✅ {success}
              </div>
            )}

            {/* Create Branch Card */}
            <div style={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '16px', padding: '24px', marginBottom: '24px', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#111827', marginTop: 0, marginBottom: '16px' }}>
                ➕ Create New Branch Account
              </h2>

              {formError && (
                <div style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', borderRadius: '6px', padding: '8px 12px', marginBottom: '16px', fontSize: '0.875rem' }}>
                  {formError}
                </div>
              )}

              <form onSubmit={handleCreateBranch}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                      Branch Name *
                    </label>
                    <input
                      name="branchName"
                      type="text"
                      placeholder="e.g. Rajkot Branch"
                      value={formData.branchName}
                      onChange={handleChange}
                      style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '0.875rem' }}
                      required
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                      Login Email *
                    </label>
                    <input
                      name="email"
                      type="email"
                      placeholder="rajkot@transport.com"
                      value={formData.email}
                      onChange={handleChange}
                      style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '0.875rem' }}
                      required
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                      Mobile Number *
                    </label>
                    <input
                      name="mobile"
                      type="tel"
                      maxLength={10}
                      placeholder="10-digit mobile"
                      value={formData.mobile}
                      onChange={(e) => setFormData({ ...formData, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                      style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '0.875rem' }}
                      required
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                      Password *
                    </label>
                    <input
                      name="password"
                      type="password"
                      placeholder="Min 6 characters"
                      value={formData.password}
                      onChange={handleChange}
                      style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '0.875rem' }}
                      required
                    />
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                      Shop / Hub Address <span style={{ color: '#6b7280', fontWeight: 400 }}>(optional)</span>
                    </label>
                    <input
                      name="shopAddress"
                      type="text"
                      placeholder="e.g. Shop No. 4, Nr. Railway Station, Rajkot"
                      value={formData.shopAddress}
                      onChange={handleChange}
                      style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '0.875rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                      Contact Person at Hub <span style={{ color: '#6b7280', fontWeight: 400 }}>(optional)</span>
                    </label>
                    <input
                      name="contactPersonName"
                      type="text"
                      placeholder="e.g. Ramesh Patel"
                      value={formData.contactPersonName}
                      onChange={handleChange}
                      style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '0.875rem' }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    background: '#ea580c',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '10px 24px',
                    fontWeight: 700,
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                  }}
                >
                  {submitting ? 'Creating Branch...' : 'Create Branch Account'}
                </button>
              </form>
            </div>

            {/* Existing Branches List Card */}
            <div style={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#111827', marginTop: 0, marginBottom: '16px' }}>
                📋 Company Branch Accounts ({branches.length})
              </h2>

              {loading ? (
                <p style={{ textAlign: 'center', color: '#6b7280', padding: '20px' }}>Loading branches...</p>
              ) : branches.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px 0', color: '#6b7280' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '6px' }}>🏢</div>
                  <p style={{ margin: 0, fontWeight: 500 }}>No branch accounts created yet.</p>
                  <p style={{ fontSize: '0.8125rem', margin: '4px 0 0 0', color: '#9ca3af' }}>
                    Use the form above to add branch logins for your company offices.
                  </p>
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                    <thead>
                      <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb', textAlign: 'left', color: '#4b5563', textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.05em' }}>
                        <th style={{ padding: '10px 12px' }}>Branch Name</th>
                        <th style={{ padding: '10px 12px' }}>Email</th>
                        <th style={{ padding: '10px 12px' }}>Mobile</th>
                        <th style={{ padding: '10px 12px' }}>Hub Address</th>
                        <th style={{ padding: '10px 12px' }}>Contact Person</th>
                        <th style={{ padding: '10px 12px' }}>Status</th>
                        <th style={{ padding: '10px 12px' }}>Created</th>
                        <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {branches.map((b) => (
                        <Fragment key={b._id}>
                          <tr style={{ borderBottom: editShopMap[b._id] ? 'none' : '1px solid #f3f4f6' }}>
                            <td style={{ padding: '12px', fontWeight: 700, color: '#111827' }}>
                              🏢 {b.name}
                            </td>
                            <td style={{ padding: '12px', color: '#4b5563' }}>{b.email}</td>
                            <td style={{ padding: '12px', color: '#4b5563' }}>{b.mobile}</td>
                            <td style={{ padding: '12px', color: '#4b5563', fontSize: '0.8125rem', maxWidth: '180px' }}>
                              {b.shopAddress ? (
                                <span title={b.shopAddress}>{b.shopAddress.length > 40 ? b.shopAddress.slice(0, 40) + '…' : b.shopAddress}</span>
                              ) : (
                                <span style={{ color: '#9ca3af', fontStyle: 'italic' }}>—</span>
                              )}
                            </td>
                            <td style={{ padding: '12px', color: '#4b5563', fontSize: '0.8125rem' }}>
                              {b.contactPersonName || <span style={{ color: '#9ca3af', fontStyle: 'italic' }}>—</span>}
                            </td>
                            <td style={{ padding: '12px' }}>
                              <span style={{ background: '#dcfce7', color: '#166534', fontSize: '0.75rem', fontWeight: 700, padding: '2px 8px', borderRadius: '12px' }}>
                                Approved (Inherited)
                              </span>
                            </td>
                            <td style={{ padding: '12px', color: '#6b7280', fontSize: '0.8125rem' }}>
                              {new Date(b.createdAt).toLocaleDateString()}
                            </td>
                            <td style={{ padding: '12px', textAlign: 'right' }}>
                              <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                                <button
                                  onClick={() => handleToggleEditShop(b._id, b)}
                                  style={{
                                    background: editShopMap[b._id] ? '#f0fdf4' : '#eff6ff',
                                    color: editShopMap[b._id] ? '#166534' : '#1d4ed8',
                                    border: `1px solid ${editShopMap[b._id] ? '#bbf7d0' : '#bfdbfe'}`,
                                    borderRadius: '6px',
                                    padding: '4px 10px',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {editShopMap[b._id] ? '✕ Close' : '🏪 Edit Hub'}
                                </button>
                                <button
                                  onClick={() => handleRemoveBranch(b._id, b.name)}
                                  style={{
                                    background: '#fef2f2',
                                    color: '#dc2626',
                                    border: '1px solid #fecaca',
                                    borderRadius: '6px',
                                    padding: '4px 10px',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  Remove
                                </button>
                              </div>
                            </td>
                          </tr>

                          {/* Inline hub edit panel */}
                          {editShopMap[b._id] && (
                            <tr key={`${b._id}-shop`} style={{ borderBottom: '1px solid #f3f4f6', background: '#f8fafc' }}>
                              <td colSpan={8} style={{ padding: '16px 20px' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '600px' }}>
                                  <p style={{ margin: 0, fontSize: '0.8125rem', fontWeight: 700, color: '#374151' }}>🏪 Edit Hub Details for {b.name}</p>

                                  {shopFeedbackMap[b._id] && (
                                    <div style={{
                                      padding: '8px 12px',
                                      borderRadius: '6px',
                                      fontSize: '0.8125rem',
                                      fontWeight: 600,
                                      background: shopFeedbackMap[b._id].type === 'success' ? '#f0fdf4' : '#fef2f2',
                                      color: shopFeedbackMap[b._id].type === 'success' ? '#166534' : '#991b1b',
                                      border: `1px solid ${shopFeedbackMap[b._id].type === 'success' ? '#bbf7d0' : '#fecaca'}`,
                                    }}>
                                      {shopFeedbackMap[b._id].message}
                                    </div>
                                  )}

                                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                    <div>
                                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>Shop / Hub Address</label>
                                      <input
                                        type="text"
                                        value={editShopMap[b._id].shopAddress}
                                        onChange={(e) => setEditShopMap((prev) => ({ ...prev, [b._id]: { ...prev[b._id], shopAddress: e.target.value } }))}
                                        placeholder="e.g. Shop No. 4, Nr. Railway Station, Rajkot"
                                        style={{ width: '100%', padding: '8px 10px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.8125rem', boxSizing: 'border-box' }}
                                      />
                                    </div>
                                    <div>
                                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>Contact Person at Hub</label>
                                      <input
                                        type="text"
                                        value={editShopMap[b._id].contactPersonName}
                                        onChange={(e) => setEditShopMap((prev) => ({ ...prev, [b._id]: { ...prev[b._id], contactPersonName: e.target.value } }))}
                                        placeholder="e.g. Ramesh Patel"
                                        style={{ width: '100%', padding: '8px 10px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.8125rem', boxSizing: 'border-box' }}
                                      />
                                    </div>
                                  </div>

                                  <div>
                                    <button
                                      onClick={() => handleSaveShopDetails(b._id, b.name)}
                                      disabled={shopSavingMap[b._id]}
                                      style={{
                                        background: '#0891b2',
                                        color: '#fff',
                                        border: 'none',
                                        borderRadius: '6px',
                                        padding: '7px 18px',
                                        fontSize: '0.8125rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        opacity: shopSavingMap[b._id] ? 0.7 : 1,
                                      }}
                                    >
                                      {shopSavingMap[b._id] ? 'Saving...' : 'Save Hub Details'}
                                    </button>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
