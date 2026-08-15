import { useState, useEffect } from 'react';
import CustomerHeader from './CustomerHeader';
import api from '../../api/axios';

export default function CustomerComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [relatedBookingId, setRelatedBookingId] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [compRes, bookRes] = await Promise.all([
        api.get('/complaint/my-complaints').catch(() => null),
        api.get('/booking/my-bookings').catch(() => null),
      ]);
      if (compRes?.data) setComplaints(compRes.data.complaints || []);
      if (bookRes?.data) setBookings(bookRes.data.bookings || []);
    } catch (err) {
      setError('Failed to load complaint history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) {
      setError('Please provide a subject and description for your complaint.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      setMessage('');
      const res = await api.post('/complaint/create', {
        subject,
        description,
        relatedBookingId: relatedBookingId || null,
      });
      setMessage(`✅ ${res.data.message}`);
      setSubject('');
      setDescription('');
      setRelatedBookingId('');
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit complaint');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <CustomerHeader />

      <main style={{ maxWidth: '900px', margin: '0 auto', padding: '1.75rem 1rem 3rem' }}>
        <div style={{ marginBottom: '1.5rem' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#0f172a', margin: '0 0 4px', letterSpacing: '-0.02em' }}>
            Customer Complaints & Support 💬
          </h1>
          <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>
            Submit feedback, report delivery issues, or lodge formal complaints directly to System Administration.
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

        {/* Submit Complaint Card */}
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.5rem', marginBottom: '2rem', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem' }}>
            Submit a New Complaint
          </h3>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                Subject / Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Delayed Parcel Delivery, Unresponsive Driver, Damaged Package..."
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.875rem', outline: 'none', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                Related Booking (Optional)
              </label>
              <select
                value={relatedBookingId}
                onChange={(e) => setRelatedBookingId(e.target.value)}
                style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.875rem', background: '#ffffff', outline: 'none', boxSizing: 'border-box' }}
              >
                <option value="">-- General Complaint (No specific booking) --</option>
                {bookings.map((b) => (
                  <option key={b._id} value={b._id}>
                    Booking #{b._id.toString().slice(-6)} ({b.handoverStop?.placeName} → {b.collectionStop?.placeName}) - {b.status}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                Detailed Description *
              </label>
              <textarea
                rows="4"
                required
                placeholder="Please describe what went wrong in detail..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                style={{ width: '100%', padding: '9px 12px', border: '1.5px solid #cbd5e1', borderRadius: '8px', fontSize: '0.875rem', outline: 'none', boxSizing: 'border-box' }}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              style={{
                alignSelf: 'flex-start',
                padding: '10px 22px',
                background: 'linear-gradient(135deg, #ea580c, #c2410c)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                fontWeight: 800,
                fontSize: '0.875rem',
                cursor: submitting ? 'not-allowed' : 'pointer',
                opacity: submitting ? 0.7 : 1,
              }}
            >
              {submitting ? 'Submitting...' : 'Submit Complaint →'}
            </button>
          </form>
        </div>

        {/* Complaints History */}
        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: '0 0 1rem' }}>
          My Submitted Complaints ({complaints.length})
        </h3>

        {loading ? (
          <div style={{ color: '#64748b', fontSize: '0.9rem' }}>Loading complaints history...</div>
        ) : complaints.length === 0 ? (
          <div style={{ background: '#ffffff', border: '1px dashed #cbd5e1', borderRadius: '14px', padding: '2rem', textAlign: 'center', color: '#64748b' }}>
            You haven't submitted any complaints yet.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {complaints.map((comp) => (
              <div key={comp._id} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.25rem', boxShadow: '0 2px 6px rgba(0,0,0,0.03)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    {comp.subject}
                  </h4>
                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: '20px',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      background: comp.status === 'resolved' ? '#dcfce7' : '#fef3c7',
                      color: comp.status === 'resolved' ? '#166534' : '#92400e',
                      border: `1px solid ${comp.status === 'resolved' ? '#bbf7d0' : '#fde68a'}`,
                    }}
                  >
                    {comp.status}
                  </span>
                </div>

                <div style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '8px', lineHeight: '1.5' }}>
                  {comp.description}
                </div>

                {comp.relatedBookingId && (
                  <div style={{ fontSize: '0.775rem', color: '#64748b', marginBottom: '6px' }}>
                    🔗 <strong>Related Booking:</strong> #{comp.relatedBookingId._id?.toString().slice(-6) || comp.relatedBookingId}
                  </div>
                )}

                {comp.adminResponse && (
                  <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '10px', padding: '0.75rem 1rem', fontSize: '0.825rem', color: '#047857', marginTop: '8px' }}>
                    🛡️ <strong>System Admin Response:</strong> {comp.adminResponse}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
