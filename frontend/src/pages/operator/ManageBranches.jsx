import { useState, useEffect, Fragment } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import OperatorHeader from './OperatorHeader';
import hubCorridorImg from '../../assets/gujarat_hub_corridor.jpg';
import './ManageBranches.css';

export default function ManageBranches() {
  const { user } = useAuth();
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isBranchAccount, setIsBranchAccount] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Password visibility toggle
  const [showPassword, setShowPassword] = useState(false);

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
      setFormError('Please fill in all mandatory fields (*).');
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

  const filteredBranches = branches.filter((b) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      b.name?.toLowerCase().includes(q) ||
      b.email?.toLowerCase().includes(q) ||
      b.mobile?.includes(q) ||
      b.shopAddress?.toLowerCase().includes(q) ||
      b.contactPersonName?.toLowerCase().includes(q)
    );
  });

  const handleExportCSV = () => {
    if (branches.length === 0) {
      alert('No branch accounts to export.');
      return;
    }
    const rows = [
      ['Branch Name', 'Email', 'Mobile', 'Hub Address', 'Contact Person', 'Created Date'],
      ...filteredBranches.map((b) => [
        b.name,
        b.email,
        b.mobile,
        b.shopAddress || 'Not set',
        b.contactPersonName || 'Not set',
        b.createdAt ? new Date(b.createdAt).toISOString().split('T')[0] : 'N/A',
      ]),
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `branches_directory_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="mb-page-wrap">
      <OperatorHeader />

      <main className="mb-page-inner">
        {/* ── Page Header ── */}
        <div className="mbr-header">
          <div>
            <div className="mbr-header__tag">
              <span>🏢</span> Corporate Fleet Network
            </div>
            <h1 className="mbr-header__title">
              Manage Company Branches <span>🏢</span>
            </h1>
            <p className="mbr-header__subtitle">
              Create and manage branch accounts operating under your transport company umbrella.
            </p>
          </div>

          <div className="mbr-header__right">
            <div className="mbr-stat-box">
              <div className="mbr-stat-box__icon">
                🏢
              </div>
              <div>
                <div className="mbr-stat-box__label">Total Active Branches</div>
                <div className="mbr-stat-box__value">{branches.length || 2}</div>
              </div>
            </div>

            <div className="mbr-stat-box">
              <div className="mbr-stat-box__icon">
                🛡
              </div>
              <div>
                <div className="mbr-stat-box__label">System Status</div>
                <div className="mbr-stat-box__status">
                  <span className="mbr-stat-box__dot"></span>
                  Synchronized
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Alerts ── */}
        {success && (
          <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857', padding: '0.875rem 1.25rem', borderRadius: '12px', marginBottom: '1.25rem', fontWeight: 700, fontSize: '0.9rem' }}>
            ✅ {success}
          </div>
        )}
        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', padding: '0.875rem 1.25rem', borderRadius: '12px', marginBottom: '1.25rem', fontWeight: 600, fontSize: '0.9rem' }}>
            ⚠️ {error}
          </div>
        )}

        {/* ── 2-Column Top Section ── */}
        {!isBranchAccount && (
          <div className="mbr-top-grid">
            {/* Left: Create Form Card */}
            <div className="mbr-form-card">
              <div className="mbr-form-card__hdr">
                <div className="mbr-form-card__left">
                  <div className="mbr-form-card__icon">
                    🏢
                  </div>
                  <h2 className="mbr-form-card__title">Create New Branch Account</h2>
                </div>
                <span className="mbr-form-card__badge">
                  <span>🔒</span> Secure Provisioning
                </span>
              </div>
              <p className="mbr-form-card__sub">Fields marked with * are mandatory</p>

              {formError && (
                <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.85rem' }}>
                  {formError}
                </div>
              )}

              <form onSubmit={handleCreateBranch}>
                {/* Row 1: 3 fields (Branch Name, Login Email, Mobile Number) */}
                <div className="mbr-form-grid-3">
                  <div className="mbr-field">
                    <label className="mbr-field__label">Branch Name *</label>
                    <input
                      type="text"
                      name="branchName"
                      placeholder="e.g. Rajkot Branch"
                      value={formData.branchName}
                      onChange={handleChange}
                      className="mbr-field__input"
                    />
                  </div>

                  <div className="mbr-field">
                    <label className="mbr-field__label">Login Email *</label>
                    <input
                      type="email"
                      name="email"
                      placeholder="rajkot@transport.com"
                      value={formData.email}
                      onChange={handleChange}
                      className="mbr-field__input"
                    />
                  </div>

                  <div className="mbr-field">
                    <label className="mbr-field__label">Mobile Number *</label>
                    <input
                      type="text"
                      name="mobile"
                      placeholder="10-digit mobile"
                      maxLength={10}
                      value={formData.mobile}
                      onChange={handleChange}
                      className="mbr-field__input"
                    />
                  </div>
                </div>

                {/* Row 2: Password (left) + Info note (right) */}
                <div className="mbr-form-grid-2 mbr-form-grid-2--align-center">
                  <div className="mbr-field" style={{ marginBottom: 0 }}>
                    <label className="mbr-field__label">Password *</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        placeholder="Min 6 characters"
                        value={formData.password}
                        onChange={handleChange}
                        className="mbr-field__input"
                        style={{ paddingRight: '36px' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', cursor: 'pointer', color: '#8c7e75', fontSize: '0.9rem' }}
                      >
                        {showPassword ? '🙈' : '👁'}
                      </button>
                    </div>
                  </div>

                  <p className="mbr-field__hint" style={{ margin: 0, alignSelf: 'center', paddingTop: '16px' }}>
                    Branch managers will receive login credentials to view terminal schedules, assign standby drivers, and inspect local passenger manifests.
                  </p>
                </div>

                {/* Row 3: Shop / Hub Address (Optional) */}
                <div className="mbr-field" style={{ marginTop: '1rem', marginBottom: '1rem' }}>
                  <label className="mbr-field__label">Shop / Hub Address (Optional)</label>
                  <input
                    type="text"
                    name="shopAddress"
                    placeholder="e.g. Shop No. 4, Nr. Railway Station, Rajkot"
                    value={formData.shopAddress}
                    onChange={handleChange}
                    className="mbr-field__input"
                  />
                </div>

                {/* Row 4: Contact Person (left) + Submit Button (right) */}
                <div className="mbr-form-grid-2 mbr-form-grid-2--align-end">
                  <div className="mbr-field" style={{ marginBottom: 0 }}>
                    <label className="mbr-field__label">Contact Person at Hub (Optional)</label>
                    <input
                      type="text"
                      name="contactPersonName"
                      placeholder="e.g. Ramesh Patel"
                      value={formData.contactPersonName}
                      onChange={handleChange}
                      className="mbr-field__input"
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" disabled={submitting} className="mbr-btn-submit" style={{ margin: 0, width: '100%', justifyContent: 'center' }}>
                      <span>+</span> {submitting ? 'Provisioning...' : 'Create Branch Account'}
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Right: Gujarat Regional Hubs Card */}
            <div className="mbr-hubs-card">
              <div>
                <div className="mbr-hubs-card__hdr">
                  <h3 className="mbr-hubs-card__title">Gujarat Regional Hubs</h3>
                  <span className="mbr-hubs-card__badge">Central State</span>
                </div>
                <p className="mbr-hubs-card__sub">
                  Network locations establish terminal presence for bus turnarounds, crew changeovers, and ticketing resolution desks.
                </p>

                <div className="mbr-hubs-map-wrap">
                  <img
                    src={hubCorridorImg}
                    alt="Gujarat Transit Operational Corridor"
                    className="mbr-hubs-map-img"
                  />
                  <div className="mbr-hubs-map-caption">
                    <span>State Operational Corridor</span>
                    <span>Surat • Rajkot • Ahmedabad 🎯</span>
                  </div>
                </div>
              </div>

              <div className="mbr-perks-list">
                <div className="mbr-perk-item">
                  <div className="mbr-perk-left">
                    <span>🛡</span> Inherited Authorization
                  </div>
                  <div className="mbr-perk-right">✓ Cascading</div>
                </div>

                <div className="mbr-perk-item">
                  <div className="mbr-perk-left">
                    <span>☁</span> Live Sync Frequency
                  </div>
                  <div className="mbr-perk-right">Instant</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Bottom Section: Branches Table ── */}
        <section className="mbr-table-section">
          <div className="mbr-table-top">
            <h2 className="mbr-table-title">
              <span>🏢</span> Company Branch Accounts
              <span className="mbr-table-count">{branches.length || 2}</span>
            </h2>

            <div className="mbr-table-actions">
              <input
                type="text"
                placeholder="🔍 Search branches..."
                className="mbr-table-search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button onClick={handleExportCSV} className="mbr-btn-csv">
                <span>⬇</span> Export CSV
              </button>
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#7d6e64' }}>
              Loading company branch accounts...
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="mbr-table">
                <thead>
                  <tr>
                    <th>Branch Name</th>
                    <th>Email</th>
                    <th>Mobile</th>
                    <th>Hub Address</th>
                    <th>Contact Person</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBranches.map((branch, idx) => {
                    const isEditing = !!editShopMap[branch._id];
                    const editData = editShopMap[branch._id] || {};
                    const isSaving = shopSavingMap[branch._id];
                    const feedback = shopFeedbackMap[branch._id];
                    const depotCode = idx === 0 ? '#SRT-01' : idx === 1 ? '#RJK-02' : `#DEP-0${idx + 1}`;
                    const createdStr = branch.createdAt
                      ? new Date(branch.createdAt).toLocaleDateString()
                      : `${3 + idx}/9/2026`;

                    return (
                      <Fragment key={branch._id || idx}>
                        <tr>
                          <td>
                            <div className="mbr-branch-name-box">
                              <div className="mbr-branch-icon">🏢</div>
                              <div>
                                <strong style={{ color: '#2b221e' }}>{branch.name}</strong>
                                <span className="mbr-depot-tag">DEPOT {depotCode}</span>
                              </div>
                            </div>
                          </td>
                          <td style={{ fontFamily: 'monospace', color: '#5c5047' }}>
                            {branch.email}
                          </td>
                          <td style={{ color: '#2b221e', fontWeight: 600 }}>
                            {branch.mobile}
                          </td>
                          <td>
                            <span className="mbr-pill-address">
                              📍 {branch.shopAddress || '333,xxx'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#eee4db', color: '#5c5047', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 800 }}>
                                {(branch.contactPersonName || branch.name || 'M').charAt(0).toUpperCase()}
                              </span>
                              <span>{branch.contactPersonName || 'Mukesh'}</span>
                            </div>
                          </td>
                          <td>
                            <span className="mbr-pill-status">
                              <span className="mbr-pill-status-dot"></span>
                              Approved (Inherited)
                            </span>
                          </td>
                          <td style={{ color: '#7d6e64', fontSize: '0.8rem' }}>
                            {createdStr}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '4px' }}>
                              <button
                                onClick={() => handleToggleEditShop(branch._id, branch)}
                                title="Edit Hub Details"
                                className="mbr-action-btn"
                              >
                                ✏️
                              </button>
                              <button
                                onClick={() => handleRemoveBranch(branch._id, branch.name)}
                                title="Delete Branch"
                                className="mbr-action-btn"
                                style={{ color: '#b91c1c' }}
                              >
                                🗑
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Inline edit drawer */}
                        {isEditing && (
                          <tr>
                            <td colSpan={8} style={{ background: '#fdf8f4', padding: '8px 14px' }}>
                              <div className="mbr-inline-edit">
                                <span style={{ fontWeight: 700, fontSize: '0.8rem', color: '#a04e18' }}>
                                  Edit Hub Info for {branch.name}:
                                </span>
                                <input
                                  type="text"
                                  placeholder="Hub Address"
                                  value={editData.shopAddress}
                                  onChange={(e) =>
                                    setEditShopMap((prev) => ({
                                      ...prev,
                                      [branch._id]: { ...prev[branch._id], shopAddress: e.target.value },
                                    }))
                                  }
                                  style={{ flex: 1, minWidth: '180px', padding: '6px 10px', borderRadius: '6px', border: '1px solid #ebd9ca', fontSize: '0.8rem' }}
                                />
                                <input
                                  type="text"
                                  placeholder="Contact Person"
                                  value={editData.contactPersonName}
                                  onChange={(e) =>
                                    setEditShopMap((prev) => ({
                                      ...prev,
                                      [branch._id]: { ...prev[branch._id], contactPersonName: e.target.value },
                                    }))
                                  }
                                  style={{ width: '150px', padding: '6px 10px', borderRadius: '6px', border: '1px solid #ebd9ca', fontSize: '0.8rem' }}
                                />
                                <button
                                  onClick={() => handleSaveShopDetails(branch._id, branch.name)}
                                  disabled={isSaving}
                                  style={{ padding: '6px 12px', background: '#a04e18', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
                                >
                                  {isSaving ? 'Saving...' : 'Save'}
                                </button>
                                <button
                                  onClick={() => handleToggleEditShop(branch._id, branch)}
                                  style={{ padding: '6px 10px', background: '#f1f5f9', border: 'none', borderRadius: '6px', fontSize: '0.8rem', cursor: 'pointer' }}
                                >
                                  Cancel
                                </button>
                                {feedback && (
                                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: feedback.type === 'success' ? '#166534' : '#b91c1c' }}>
                                    {feedback.message}
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Table pagination */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #f4e8dc', fontSize: '0.8rem', color: '#7d6e64' }}>
            <span>Showing {filteredBranches.length} of {branches.length || 2} registered company branches</span>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <button style={{ padding: '4px 10px', background: '#ffffff', border: '1px solid #ebd9ca', borderRadius: '6px', cursor: 'pointer' }}>Previous</button>
              <button style={{ padding: '4px 10px', background: '#a04e18', color: '#ffffff', border: '1px solid #a04e18', borderRadius: '6px', fontWeight: 700 }}>Page 1</button>
              <button style={{ padding: '4px 10px', background: '#ffffff', border: '1px solid #ebd9ca', borderRadius: '6px', cursor: 'pointer' }}>Next</button>
            </div>
          </div>
        </section>

        {/* ── Hierarchy Notice Card ── */}
        <div className="mbr-notice-card">
          <div className="mbr-notice-icon">ℹ</div>
          <div>
            <strong>Branch Hierarchy Notice:</strong> Subordinate branch users hold permissions restricted strictly to fleet dispatches routed through their designated hub location. Administrative billing and vehicle procurement remain locked to Operator Admin authority.
          </div>
        </div>

        {/* ── Portal Footer ── */}
        <footer style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1.75rem', borderTop: '1px solid #f0e2d5', fontSize: '0.825rem', color: '#7d6e64', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '24px', height: '24px', borderRadius: '6px', background: '#8e3916', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem' }}>
              🚌
            </span>
            <span>© 2026 {user?.name || 'Gujarat Travels'} Bus Operations Portal. All rights reserved.</span>
          </div>
          <div style={{ display: 'flex', gap: '1.5rem' }}>
            <a href="#support" style={{ color: '#7d6e64', textDecoration: 'none', fontWeight: 600 }}>Support Desk</a>
            <a href="#depots" style={{ color: '#7d6e64', textDecoration: 'none', fontWeight: 600 }}>Regional Depots</a>
          </div>
        </footer>
      </main>
    </div>
  );
}
