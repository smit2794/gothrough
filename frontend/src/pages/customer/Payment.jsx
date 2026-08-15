import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import api from '../../api/axios';
import CustomerHeader from './CustomerHeader';
import './Payment.css';

const PAYMENT_METHODS = [
  { id: 'upi', name: 'UPI (Google Pay, PhonePe, Paytm)', icon: '📱' },
  { id: 'card', name: 'Credit / Debit Card', icon: '💳' },
  { id: 'netbanking', name: 'Net Banking', icon: '🏦' },
  { id: 'wallet', name: 'Digital Wallet', icon: '👛' },
  { id: 'cash', name: 'Cash on Pickup (Pay Driver at Handover)', icon: '💵' },
];

export default function Payment() {
  const params = useParams();
  const targetBookingId = params.bookingId || params.id;
  const navigate = useNavigate();
  const location = useLocation();

  const [fare, setFare] = useState(location.state?.fare || location.state?.booking?.fare || 0);
  const [selectedMethod, setSelectedMethod] = useState('upi');
  const [cosmeticInput, setCosmeticInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  useEffect(() => {
    // If fare wasn't passed in location state, fetch from backend
    if (!fare && targetBookingId) {
      const fetchBookingFare = async () => {
        try {
          const res = await api.get('/booking/my-bookings');
          const found = res.data.bookings?.find((b) => b._id === targetBookingId);
          if (found) {
            setFare(found.fare);
          }
        } catch (err) {
          console.error('Failed to load booking details', err);
        }
      };
      fetchBookingFare();
    }
  }, [targetBookingId, fare]);

  const handlePay = async (e) => {
    e.preventDefault();
    if (!targetBookingId) {
      setError('Invalid booking reference.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await api.patch(`/booking/${targetBookingId}/pay`, {
        paymentMethod: selectedMethod,
      });

      setPaymentSuccess(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <CustomerHeader />

      <div className="payment-container">
        <div className="payment-card">
          {!paymentSuccess ? (
            <>
              <div className="payment-header">
                <h1 className="payment-title">Complete Payment</h1>
                <p className="payment-subtitle">Choose your preferred payment method to confirm booking</p>
              </div>

              {/* Fare Display Box */}
              <div className="payment-amount-box">
                <span className="payment-amount-label">Total Amount Payable</span>
                <span className="payment-amount-val">₹{fare}</span>
              </div>

              {error && <p style={{ color: '#dc2626', textAlign: 'center', marginBottom: '1rem' }}>{error}</p>}

              <form onSubmit={handlePay}>
                {/* Payment Methods Selection */}
                <div className="payment-methods">
                  {PAYMENT_METHODS.map((method) => (
                    <div key={method.id}>
                      <div
                        className={`payment-method-card ${selectedMethod === method.id ? 'payment-method-card--selected' : ''}`}
                        onClick={() => setSelectedMethod(method.id)}
                      >
                        <input
                          type="radio"
                          id={method.id}
                          name="paymentMethod"
                          checked={selectedMethod === method.id}
                          onChange={() => setSelectedMethod(method.id)}
                        />
                        <span className="payment-method-icon">{method.icon}</span>
                        <span className="payment-method-name">{method.name}</span>
                      </div>

                      {/* Cosmetic Placeholder Inputs */}
                      {selectedMethod === method.id && method.id === 'upi' && (
                        <div className="payment-input-group">
                          <input
                            type="text"
                            className="form-control"
                            placeholder="Enter UPI ID (e.g. user@upi)"
                            value={cosmeticInput}
                            onChange={(e) => setCosmeticInput(e.target.value)}
                          />
                        </div>
                      )}

                      {selectedMethod === method.id && method.id === 'card' && (
                        <div className="payment-input-group" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          <input
                            type="text"
                            className="form-control"
                            placeholder="Card Number (16 digits)"
                            value={cosmeticInput}
                            onChange={(e) => setCosmeticInput(e.target.value)}
                          />
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                            <input type="text" className="form-control" placeholder="MM/YY" />
                            <input type="password" className="form-control" placeholder="CVV" maxLength={4} />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <button type="submit" className="btn-pay-now" disabled={loading}>
                  {loading ? 'Processing...' : selectedMethod === 'cash' ? 'Confirm Cash Payment on Pickup' : `Pay ₹${fare} Now`}
                </button>
              </form>
            </>
          ) : (
            <div className="payment-success-box">
              <div className="success-icon">🎉</div>
              <h2 className="success-title">
                {selectedMethod === 'cash' ? 'Cash Payment Selection Confirmed!' : 'Payment Successful!'}
              </h2>
              <p className="success-desc">
                {selectedMethod === 'cash'
                  ? `Your parcel booking has been confirmed with Cash on Pickup. Pay ₹${fare} in cash to the bus driver at handover.`
                  : 'Your parcel booking has been confirmed. You can view your booking details and track delivery status in My Bookings.'}
              </p>
              <button
                type="button"
                className="btn-pay-now"
                onClick={() => navigate('/customer/my-bookings')}
              >
                Go to My Bookings
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
