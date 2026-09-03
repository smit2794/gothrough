import { useState, useEffect } from 'react';
import api from '../../api/axios';
import OperatorHeader from './OperatorHeader';

export default function OperatorProfile() {
  const [profile, setProfile] = useState({ name: '', email: '', mobile: '', role: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profileMessage, setProfileMessage] = useState('');

  // Password change state
  const [passData, setPassData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passLoading, setPassLoading] = useState(false);
  const [passMessage, setPassMessage] = useState('');
  const [passError, setPassError] = useState('');

  // Shop / Hub details state
  const [shopData, setShopData] = useState({ shopAddress: '', contactPersonName: '' });
  const [shopLoading, setShopLoading] = useState(false);
  const [shopMessage, setShopMessage] = useState('');
  const [shopError, setShopError] = useState('');

  const fetchProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/auth/me');
      if (res.data.user) {
        setProfile({
          name: res.data.user.name || '',
          email: res.data.user.email || '',
          mobile: res.data.user.mobile || '',
          role: res.data.user.role || '',
        });
        setShopData({
          shopAddress: res.data.user.shopAddress || '',
          contactPersonName: res.data.user.contactPersonName || '',
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load profile details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileMessage('');
    setError('');
    try {
      const res = await api.patch('/auth/update-profile', {
        name: profile.name,
        mobile: profile.mobile,
      });
      setProfileMessage(res.data.message || 'Operator details updated successfully!');
      if (res.data.user) {
        setProfile((prev) => ({
          ...prev,
          name: res.data.user.name,
          mobile: res.data.user.mobile,
        }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPassMessage('');
    setPassError('');

    if (passData.newPassword !== passData.confirmPassword) {
      setPassError('New passwords do not match');
      return;
    }

    if (passData.newPassword.length < 6) {
      setPassError('New password must be at least 6 characters long');
      return;
    }

    setPassLoading(true);
    try {
      const res = await api.patch('/auth/change-password', {
        currentPassword: passData.currentPassword,
        newPassword: passData.newPassword,
      });
      setPassMessage(res.data.message || 'Password changed successfully!');
      setPassData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPassError(err.response?.data?.message || 'Failed to change password');
    } finally {
      setPassLoading(false);
    }
  };

  const handleUpdateShopDetails = async (e) => {
    e.preventDefault();
    setShopMessage('');
    setShopError('');
    setShopLoading(true);
    try {
      const res = await api.patch('/user/update-shop-details', {
        shopAddress: shopData.shopAddress,
        contactPersonName: shopData.contactPersonName,
      });
      setShopMessage(res.data.message || 'Hub details updated successfully!');
      if (res.data.user) {
        setShopData({
          shopAddress: res.data.user.shopAddress || '',
          contactPersonName: res.data.user.contactPersonName || '',
        });
      }
    } catch (err) {
      setShopError(err.response?.data?.message || 'Failed to update hub details');
    } finally {
      setShopLoading(false);
    }
  };

  return (
    <div>
      <OperatorHeader />

      <div style={{ maxWidth: '800px', margin: '30px auto', padding: '0 1rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#111827', marginBottom: '0.25rem' }}>
          Operator Profile & Settings 🏢
        </h1>
        <p style={{ color: '#6b7280', fontSize: '0.9375rem', marginBottom: '1.75rem' }}>
          Manage your transport company credentials, contact details, and account security.
        </p>

        {loading && <p style={{ textAlign: 'center', marginTop: '40px' }}>Loading operator profile...</p>}

        {!loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Card 1: Company / Operator Details */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e5e7eb',
                padding: '1.5rem',
                boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
              }}
            >
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#111827', marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
                🏢 Company Details
              </h2>

              {profileMessage && <p style={{ color: '#059669', fontWeight: 600, marginBottom: '1rem' }}>{profileMessage}</p>}
              {error && <p style={{ color: '#dc2626', fontWeight: 600, marginBottom: '1rem' }}>{error}</p>}

              <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                    Company / Operator Name
                  </label>
                  <input
                    type="text"
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    required
                    placeholder="e.g. Royal Bus Express Ltd"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                    Official Contact Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={profile.mobile}
                    onChange={(e) => setProfile({ ...profile, mobile: e.target.value })}
                    required
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#6b7280', marginBottom: '4px' }}>
                    Registered Email Address (Read-only)
                  </label>
                  <input
                    type="email"
                    value={profile.email}
                    disabled
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#f8fafc', color: '#64748b', fontSize: '0.9rem' }}
                  />
                </div>

                <div style={{ textAlign: 'right', marginTop: '0.5rem' }}>
                  <button
                    type="submit"
                    style={{
                      padding: '8px 18px',
                      background: '#ea580c',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '0.875rem',
                      cursor: 'pointer',
                    }}
                  >
                    Save Company Info
                  </button>
                </div>
              </form>
            </div>

            {/* Card 2: Security & Password */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e5e7eb',
                padding: '1.5rem',
                boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
              }}
            >
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#111827', marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
                🔒 Account Password & Security
              </h2>

              {passMessage && <p style={{ color: '#059669', fontWeight: 600, marginBottom: '1rem' }}>{passMessage}</p>}
              {passError && <p style={{ color: '#dc2626', fontWeight: 600, marginBottom: '1rem' }}>{passError}</p>}

              <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                    Current Password
                  </label>
                  <input
                    type="password"
                    value={passData.currentPassword}
                    onChange={(e) => setPassData({ ...passData, currentPassword: e.target.value })}
                    required
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                    New Password
                  </label>
                  <input
                    type="password"
                    value={passData.newPassword}
                    onChange={(e) => setPassData({ ...passData, newPassword: e.target.value })}
                    required
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={passData.confirmPassword}
                    onChange={(e) => setPassData({ ...passData, confirmPassword: e.target.value })}
                    required
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                  />
                </div>

                <div style={{ textAlign: 'right', marginTop: '0.5rem' }}>
                  <button
                    type="submit"
                    disabled={passLoading}
                    style={{
                      padding: '8px 18px',
                      background: '#152238',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '0.875rem',
                      cursor: 'pointer',
                    }}
                  >
                    {passLoading ? 'Updating...' : 'Change Password'}
                  </button>
                </div>
              </form>
            </div>
            {/* Card 3: Hub / Shop Details */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e5e7eb',
                padding: '1.5rem',
                boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
              }}
            >
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#111827', marginBottom: '0.25rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
                🏪 Hub / Shop Details
              </h2>
              <p style={{ fontSize: '0.8125rem', color: '#6b7280', marginTop: 0, marginBottom: '1rem' }}>
                If your account operates a physical parcel hub or shop, enter its address and the name of the staff contact person here. These details are frozen into bus routes when you are linked as a Branch Stop.
              </p>

              {shopMessage && <p style={{ color: '#059669', fontWeight: 600, marginBottom: '1rem' }}>{shopMessage}</p>}
              {shopError && <p style={{ color: '#dc2626', fontWeight: 600, marginBottom: '1rem' }}>{shopError}</p>}

              <form onSubmit={handleUpdateShopDetails} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                    Shop / Hub Address
                  </label>
                  <textarea
                    rows={3}
                    value={shopData.shopAddress}
                    onChange={(e) => setShopData({ ...shopData, shopAddress: e.target.value })}
                    placeholder="e.g. Shop No. 4, Navjivan Complex, Nr. Railway Station, Rajkot — 360001"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem', resize: 'vertical', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                    Contact Person at Hub
                  </label>
                  <input
                    type="text"
                    value={shopData.contactPersonName}
                    onChange={(e) => setShopData({ ...shopData, contactPersonName: e.target.value })}
                    placeholder="e.g. Ramesh Patel"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                  />
                </div>

                <div style={{ textAlign: 'right', marginTop: '0.5rem' }}>
                  <button
                    type="submit"
                    disabled={shopLoading}
                    style={{
                      padding: '8px 18px',
                      background: '#0891b2',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '0.875rem',
                      cursor: 'pointer',
                      opacity: shopLoading ? 0.7 : 1,
                    }}
                  >
                    {shopLoading ? 'Saving...' : 'Save Hub Details'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
