import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [demoToken, setDemoToken] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');
    setDemoToken(null);

    try {
      const res = await api.post('/auth/forgot-password', { email });
      setMessage(res.data.message || 'Reset instructions generated.');
      if (res.data.resetToken) {
        setDemoToken(res.data.resetToken);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to request password reset');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '440px', margin: '60px auto', padding: '0 1rem' }}>
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '2rem', boxShadow: '0 4px 16px rgba(0,0,0,0.06)' }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.5rem', textAlign: 'center' }}>
          Forgot Password? 🔑
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.9rem', textAlign: 'center', marginBottom: '1.5rem' }}>
          Enter your registered account email to receive password reset instructions.
        </p>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
              Email Address
            </label>
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9375rem' }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '12px',
              background: 'linear-gradient(135deg, #ea580c, #c2410c)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 800,
              fontSize: '0.95rem',
              cursor: 'pointer',
            }}
          >
            {loading ? 'Processing...' : 'Send Reset Instructions'}
          </button>
        </form>

        {message && (
          <div style={{ marginTop: '1.25rem', padding: '0.875rem 1rem', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '10px', color: '#166534', fontSize: '0.875rem' }}>
            {message}
          </div>
        )}

        {demoToken && (
          <div style={{ marginTop: '1.25rem', padding: '1rem', background: '#fff7ed', border: '1.5px solid #fed7aa', borderRadius: '10px' }}>
            <div style={{ fontSize: '0.8125rem', fontWeight: 800, color: '#9a3412', textTransform: 'uppercase', marginBottom: '4px' }}>
              🛠️ Demo Mode Token Notice
            </div>
            <p style={{ fontSize: '0.85rem', color: '#c2410c', margin: '0 0 8px' }}>
              In demo mode, your password reset token is generated directly below:
            </p>
            <code style={{ display: 'block', background: '#ffffff', padding: '6px 8px', borderRadius: '6px', fontSize: '0.78rem', wordBreak: 'break-all', border: '1px solid #fdba74', color: '#0f172a', fontWeight: 700 }}>
              {demoToken}
            </code>
            <button
              onClick={() => navigate(`/reset-password?token=${demoToken}`)}
              style={{
                marginTop: '10px',
                width: '100%',
                padding: '8px 12px',
                background: '#ea580c',
                color: '#ffffff',
                border: 'none',
                borderRadius: '6px',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              Go to Reset Password Form →
            </button>
          </div>
        )}

        {error && (
          <p style={{ color: '#dc2626', fontSize: '0.875rem', fontWeight: 600, marginTop: '1rem', textAlign: 'center' }}>
            {error}
          </p>
        )}

        <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.875rem' }}>
          <Link to="/login" style={{ color: '#ea580c', fontWeight: 700, textDecoration: 'none' }}>
            ← Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
