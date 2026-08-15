import { useState, useEffect } from 'react';
import api from '../../api/axios';
import CustomerHeader from './CustomerHeader';

export default function Profile() {
  const [profile, setProfile] = useState({ name: '', email: '', mobile: '', role: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profileMessage, setProfileMessage] = useState('');

  // Password change state
  const [passData, setPassData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passLoading, setPassLoading] = useState(false);
  const [passMessage, setPassMessage] = useState('');
  const [passError, setPassError] = useState('');

  // Saved receivers state (Phase 5)
  const [savedReceivers, setSavedReceivers] = useState([]);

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
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load user profile');
    } finally {
      setLoading(false);
    }
  };

  const fetchSavedReceivers = async () => {
    try {
      const res = await api.get('/saved-receiver/my-receivers');
      setSavedReceivers(res.data.receivers || []);
    } catch {
      // Ignore if endpoint not yet created
    }
  };

  useEffect(() => {
    fetchProfile();
    fetchSavedReceivers();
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
      setProfileMessage(res.data.message || 'Profile updated successfully!');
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

  const handleDeleteReceiver = async (receiverId) => {
    if (!window.confirm('Remove this saved receiver?')) return;
    try {
      await api.delete(`/saved-receiver/${receiverId}`);
      setSavedReceivers((prev) => prev.filter((r) => r._id !== receiverId));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete saved receiver');
    }
  };

  return (
    <div>
      <CustomerHeader />

      <div style={{ maxWidth: '750px', margin: '30px auto', padding: '0 1rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', marginBottom: '0.25rem' }}>
          Account Settings & Profile 👤
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.9375rem', marginBottom: '1.75rem' }}>
          Manage your personal details, security settings, and saved parcel receivers.
        </p>

        {loading && <p style={{ textAlign: 'center', marginTop: '30px' }}>Loading your profile...</p>}
        {error && <p style={{ color: '#dc2626', fontWeight: 600, marginBottom: '1rem' }}>{error}</p>}

        {!loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Card 1: Profile Information */}
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 4px 12px rgba(0,0,0,0.04)' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                📝 Personal Details
              </h2>

              <form onSubmit={handleUpdateProfile}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#64748b', marginBottom: '4px' }}>
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={profile.name}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#64748b', marginBottom: '4px' }}>
                      Mobile Number
                    </label>
                    <input
                      type="text"
                      required
                      value={profile.mobile}
                      onChange={(e) => setProfile({ ...profile, mobile: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#64748b', marginBottom: '4px' }}>
                      Email Address (Read-Only)
                    </label>
                    <input
                      type="email"
                      disabled
                      value={profile.email}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#f8fafc', color: '#64748b', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#64748b', marginBottom: '4px' }}>
                      Account Role
                    </label>
                    <input
                      type="text"
                      disabled
                      value={profile.role?.toUpperCase()}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#f8fafc', color: '#64748b', fontSize: '0.9rem', fontWeight: 700 }}
                    />
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <button
                    type="submit"
                    style={{
                      padding: '9px 18px',
                      background: '#ea580c',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 800,
                      fontSize: '0.875rem',
                      cursor: 'pointer',
                    }}
                  >
                    Save Profile Changes
                  </button>
                </div>
              </form>

              {profileMessage && (
                <p style={{ color: '#059669', fontSize: '0.85rem', fontWeight: 700, marginTop: '10px' }}>
                  {profileMessage}
                </p>
              )}
            </div>

            {/* Card 2: Change Password */}
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 4px 12px rgba(0,0,0,0.04)' }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                🔒 Security & Password
              </h2>

              <form onSubmit={handleChangePassword}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#64748b', marginBottom: '4px' }}>
                      Current Password
                    </label>
                    <input
                      type="password"
                      required
                      value={passData.currentPassword}
                      onChange={(e) => setPassData({ ...passData, currentPassword: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#64748b', marginBottom: '4px' }}>
                      New Password
                    </label>
                    <input
                      type="password"
                      required
                      value={passData.newPassword}
                      onChange={(e) => setPassData({ ...passData, newPassword: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#64748b', marginBottom: '4px' }}>
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      required
                      value={passData.confirmPassword}
                      onChange={(e) => setPassData({ ...passData, confirmPassword: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                    />
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <button
                    type="submit"
                    disabled={passLoading}
                    style={{
                      padding: '9px 18px',
                      background: '#0f172a',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 800,
                      fontSize: '0.875rem',
                      cursor: 'pointer',
                    }}
                  >
                    {passLoading ? 'Updating Password...' : 'Update Password'}
                  </button>
                </div>
              </form>

              {passMessage && (
                <p style={{ color: '#059669', fontSize: '0.85rem', fontWeight: 700, marginTop: '10px' }}>
                  {passMessage}
                </p>
              )}
              {passError && (
                <p style={{ color: '#dc2626', fontSize: '0.85rem', fontWeight: 700, marginTop: '10px' }}>
                  {passError}
                </p>
              )}
            </div>

            {/* Card 3: Saved Receivers (Phase 5) */}
            {savedReceivers.length > 0 && (
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 4px 12px rgba(0,0,0,0.04)' }}>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  📦 Saved Parcel Receivers
                </h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {savedReceivers.map((rec) => (
                    <div
                      key={rec._id}
                      style={{
                        padding: '10px 14px',
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '10px',
                        display: 'flex',
                        justify: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <strong style={{ color: '#0f172a', fontSize: '0.9rem' }}>👤 {rec.name}</strong>
                        <span style={{ fontSize: '0.825rem', color: '#64748b', marginLeft: '10px' }}>📞 {rec.mobile}</span>
                      </div>
                      <button
                        onClick={() => handleDeleteReceiver(rec._id)}
                        style={{
                          padding: '4px 10px',
                          background: '#fee2e2',
                          color: '#dc2626',
                          border: 'none',
                          borderRadius: '6px',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
