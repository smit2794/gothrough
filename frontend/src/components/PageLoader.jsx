import { useEffect, useState } from 'react';

export default function PageLoader() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 850);

    return () => clearTimeout(timer);
  }, []);

  if (!loading) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 9999,
        background: '#070d19',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justify: 'center',
        color: '#ffffff',
        transition: 'opacity 0.4s ease-out',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '1.25rem',
        }}
      >
        <div
          style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #ea580c, #c2410c)',
            display: 'flex',
            alignItems: 'center',
            justify: 'center',
            boxShadow: '0 0 20px rgba(234, 88, 12, 0.5)',
            animation: 'pulse 1.5s ease-in-out infinite',
          }}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 6v6M15 6v6M2 12h19.6M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H6c-1.1 0-2.1.8-2.4 1.8l-1.4 5c-.1.4-.2.8-.2 1.2 0 .4.1.8.2 1.2.3 1.1.8 2.8.8 2.8h3" />
            <circle cx="7" cy="18" r="2" />
            <circle cx="17" cy="18" r="2" />
          </svg>
        </div>
        <span style={{ fontSize: '1.75rem', fontWeight: 900, fontFamily: 'Outfit, sans-serif', letterSpacing: '-0.03em' }}>
          GoThrough
        </span>
      </div>

      <div style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
        Loading Logistics Network...
      </div>

      {/* Loading Progress Bar */}
      <div
        style={{
          width: '180px',
          height: '3px',
          background: 'rgba(255, 255, 255, 0.1)',
          borderRadius: '4px',
          marginTop: '1rem',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            background: '#ea580c',
            borderRadius: '4px',
            animation: 'loaderProgress 0.8s ease-in-out forwards',
          }}
        />
      </div>
    </div>
  );
}
