import { useState, useEffect } from 'react';
import api from '../api/axios';

export default function AnnouncementBanner() {
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await api.get('/admin/public-settings');
        if (res.data?.settings) {
          setSettings(res.data.settings);
        }
      } catch (err) {}
    };

    fetchSettings();
  }, []);

  if (!settings) return null;

  const showMaintenance = settings.maintenanceMode;
  const showAnnouncement = settings.announcementBanner?.active && settings.announcementBanner?.text;

  if (!showMaintenance && !showAnnouncement) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', width: '100%' }}>
      {showMaintenance && (
        <div
          style={{
            background: 'linear-gradient(135deg, #dc2626, #b91c1c)',
            color: '#ffffff',
            padding: '8px 16px',
            textAlign: 'center',
            fontSize: '0.85rem',
            fontWeight: 800,
            letterSpacing: '0.02em',
            boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
          }}
        >
          🚨 <strong>SYSTEM MAINTENANCE ALERT:</strong> The platform is currently undergoing scheduled maintenance. Some features may be restricted.
        </div>
      )}

      {showAnnouncement && (
        <div
          style={{
            background: 'linear-gradient(135deg, #ea580c, #c2410c)',
            color: '#ffffff',
            padding: '8px 16px',
            textAlign: 'center',
            fontSize: '0.85rem',
            fontWeight: 700,
            letterSpacing: '0.01em',
            boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
          }}
        >
          📢 <strong>ANNOUNCEMENT:</strong> {settings.announcementBanner.text}
        </div>
      )}
    </div>
  );
}
