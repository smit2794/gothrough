import { Link } from 'react-router-dom';
import './AuthLayout.css';

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="auth-layout">
      {/* Left panel — branding */}
      <div className="auth-brand">
        <div className="auth-brand-content">
          <div className="auth-brand-logo">
            <div className="auth-brand-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 6v6M15 6v6M2 12h19.6M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H6c-1.1 0-2.1.8-2.4 1.8l-1.4 5c-.1.4-.2.8-.2 1.2 0 .4.1.8.2 1.2.3 1.1.8 2.8.8 2.8h3" />
                <circle cx="7" cy="18" r="2" />
                <circle cx="17" cy="18" r="2" />
              </svg>
            </div>
            <Link to="/" className="auth-brand-name">GoThrough</Link>
          </div>
          <h1 className="auth-brand-headline">
            Delivering parcels,<br />
            <span className="auth-brand-accent">the smarter way.</span>
          </h1>
          <p className="auth-brand-desc">
            India's first bus-based parcel delivery network. 
            Fast, affordable, and eco-friendly — powered by the routes 
            that already connect your cities.
          </p>
          <div className="auth-brand-stats">
            <div className="auth-stat">
              <span className="auth-stat-number">500+</span>
              <span className="auth-stat-label">Bus Routes</span>
            </div>
            <div className="auth-stat">
              <span className="auth-stat-number">50K+</span>
              <span className="auth-stat-label">Deliveries</span>
            </div>
            <div className="auth-stat">
              <span className="auth-stat-number">98%</span>
              <span className="auth-stat-label">On Time</span>
            </div>
          </div>
        </div>
        {/* Decorative elements */}
        <div className="auth-brand-pattern" aria-hidden="true">
          <div className="auth-pattern-circle auth-pattern-circle--1"></div>
          <div className="auth-pattern-circle auth-pattern-circle--2"></div>
          <div className="auth-pattern-circle auth-pattern-circle--3"></div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="auth-form-panel">
        <div className="auth-form-container">
          <div className="auth-form-header">
            <div className="auth-mobile-logo">
              <div className="auth-brand-icon auth-brand-icon--small">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 6v6M15 6v6M2 12h19.6M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H6c-1.1 0-2.1.8-2.4 1.8l-1.4 5c-.1.4-.2.8-.2 1.2 0 .4.1.8.2 1.2.3 1.1.8 2.8.8 2.8h3" />
                  <circle cx="7" cy="18" r="2" />
                  <circle cx="17" cy="18" r="2" />
                </svg>
              </div>
              <Link to="/" className="auth-brand-name auth-brand-name--small">GoThrough</Link>
            </div>
            <h2 className="auth-form-title">{title}</h2>
            {subtitle && <p className="auth-form-subtitle">{subtitle}</p>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
