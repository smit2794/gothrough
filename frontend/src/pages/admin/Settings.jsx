import { useState, useEffect } from 'react';
import AdminHeader from './AdminHeader';
import api from '../../api/axios';

export default function AdminSettings() {
  const [platformFee, setPlatformFee] = useState(5.0);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maxWeight, setMaxWeight] = useState(50);
  const [cancellationFee, setCancellationFee] = useState(20);
  const [minWalletBalance, setMinWalletBalance] = useState(100);
  const [announcementText, setAnnouncementText] = useState('');
  const [announcementActive, setAnnouncementActive] = useState(false);
  const [bannedItems, setBannedItems] = useState([]);
  const [newItemText, setNewItemText] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/settings');
      const s = res.data.settings || {};
      setPlatformFee(s.platformFeePercentage ?? 5.0);
      setMaintenanceMode(s.maintenanceMode ?? false);
      setMaxWeight(s.maxParcelWeightKg ?? 50);
      setCancellationFee(s.defaultCancellationFee ?? 20);
      setMinWalletBalance(s.minWalletBalance ?? 100);
      setAnnouncementText(s.announcementBanner?.text || '');
      setAnnouncementActive(s.announcementBanner?.active ?? false);
      setBannedItems(s.bannedItemTypes || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load platform settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError('');
      setMessage('');
      const res = await api.patch('/admin/settings', {
        platformFeePercentage: Number(platformFee),
        maintenanceMode: Boolean(maintenanceMode),
        maxParcelWeightKg: Number(maxWeight),
        defaultCancellationFee: Number(cancellationFee),
        minWalletBalance: Number(minWalletBalance),
        bannedItemTypes: bannedItems,
        announcementBanner: {
          text: announcementText.trim(),
          active: Boolean(announcementActive),
        },
      });
      setMessage(`✅ ${res.data.message}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update platform settings');
    } finally {
      setSaving(false);
    }
  };

  const handleAddBannedItem = () => {
    if (newItemText.trim() && !bannedItems.includes(newItemText.trim())) {
      setBannedItems([...bannedItems, newItemText.trim()]);
      setNewItemText('');
    }
  };

  const handleRemoveBannedItem = (itemToRemove) => {
    setBannedItems(bannedItems.filter((i) => i !== itemToRemove));
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <AdminHeader />

      <main style={{ maxWidth: '950px', margin: '0 auto', padding: '1.75rem 1rem 3rem' }}>
        <div style={{ marginBottom: '1.5rem' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0f172a', margin: '0 0 4px', letterSpacing: '-0.02em' }}>
            System Platform Settings & Rules
          </h1>
          <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>
            Configure global platform fees, maintenance mode, system-wide announcements, and parcel rules.
          </p>
        </div>

        {message && (
          <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857', padding: '0.875rem 1rem', borderRadius: '12px', marginBottom: '1.25rem', fontWeight: 700 }}>
            {message}
          </div>
        )}

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', padding: '0.875rem 1rem', borderRadius: '12px', marginBottom: '1.25rem', fontWeight: 600 }}>
            ⚠️ {error}
          </div>
        )}

        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
            Loading settings...
          </div>
        ) : (
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Maintenance Mode Warning Card */}
            <div
              style={{
                background: maintenanceMode ? '#fef2f2' : '#ffffff',
                border: `1.5px solid ${maintenanceMode ? '#fca5a5' : '#e2e8f0'}`,
                borderRadius: '16px',
                padding: '1.5rem',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: maintenanceMode ? '#991b1b' : '#0f172a', margin: '0 0 4px' }}>
                    🚨 System Maintenance Mode
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: maintenanceMode ? '#b91c1c' : '#64748b', margin: 0 }}>
                    When enabled, non-admin users will see a system maintenance alert on their portals.
                  </p>
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 800, fontSize: '0.9rem', color: maintenanceMode ? '#991b1b' : '#334155' }}>
                  <input
                    type="checkbox"
                    checked={maintenanceMode}
                    onChange={(e) => setMaintenanceMode(e.target.checked)}
                    style={{ width: '20px', height: '20px', cursor: 'pointer' }}
                  />
                  Enable Maintenance Mode
                </label>
              </div>
            </div>

            {/* Financial & Operational Parameters */}
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1.25rem' }}>
                ⚙️ Core Financial & Delivery Rules
              </h3>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Platform Commission Fee (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    required
                    value={platformFee}
                    onChange={(e) => setPlatformFee(e.target.value)}
                    style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Maximum Parcel Weight (kg)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={maxWeight}
                    onChange={(e) => setMaxWeight(e.target.value)}
                    style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Default Cancellation Fee (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={cancellationFee}
                    onChange={(e) => setCancellationFee(e.target.value)}
                    style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Minimum Operator Wallet Balance (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={minWalletBalance}
                    onChange={(e) => setMinWalletBalance(e.target.value)}
                    style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
              </div>
            </div>

            {/* Announcement Banner */}
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '8px' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  📢 System Announcement Banner
                </h3>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', fontWeight: 700, color: '#334155', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={announcementActive}
                    onChange={(e) => setAnnouncementActive(e.target.checked)}
                    style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                  />
                  Banner Active
                </label>
              </div>

              <textarea
                rows="2"
                placeholder="Type platform announcement text (e.g., Scheduled system update tonight from 2 AM to 4 AM)..."
                value={announcementText}
                onChange={(e) => setAnnouncementText(e.target.value)}
                style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.875rem', outline: 'none', boxSizing: 'border-box' }}
              />
            </div>

            {/* Banned Item Types Tag List */}
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem' }}>
                🚫 Banned & Hazardous Parcel Item Types
              </h3>
              <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0 0 1rem' }}>
                Prohibited item categories that cannot be transported across the bus delivery network.
              </p>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '1rem' }}>
                {bannedItems.map((item) => (
                  <span
                    key={item}
                    style={{
                      background: '#fee2e2',
                      color: '#991b1b',
                      border: '1px solid #fca5a5',
                      fontSize: '0.8125rem',
                      fontWeight: 700,
                      padding: '4px 12px',
                      borderRadius: '20px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    🚫 {item}
                    <button
                      type="button"
                      onClick={() => handleRemoveBannedItem(item)}
                      style={{ background: 'none', border: 'none', color: '#991b1b', fontWeight: 900, cursor: 'pointer', padding: 0 }}
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '8px', maxWidth: '400px' }}>
                <input
                  type="text"
                  placeholder="Add banned item (e.g. Fireworks)..."
                  value={newItemText}
                  onChange={(e) => setNewItemText(e.target.value)}
                  style={{ flex: 1, padding: '8px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.85rem', outline: 'none' }}
                />
                <button
                  type="button"
                  onClick={handleAddBannedItem}
                  style={{ padding: '8px 16px', background: '#334155', color: '#ffffff', border: 'none', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer' }}
                >
                  + Add
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              style={{
                alignSelf: 'flex-start',
                padding: '12px 28px',
                background: 'linear-gradient(135deg, #ea580c, #c2410c)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '12px',
                fontSize: '0.95rem',
                fontWeight: 900,
                cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.7 : 1,
                boxShadow: '0 4px 12px rgba(234, 88, 12, 0.25)',
              }}
            >
              {saving ? 'Saving...' : '💾 Save Platform Settings'}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
