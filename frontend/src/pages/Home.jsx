import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Hero3D from '../components/Hero3D';
import PageLoader from '../components/PageLoader';
import './Home.css';

export default function Home() {
  const { user, getDashboardPath } = useAuth();

  // Scroll detection for sticky navbar & scroll progress
  const [isScrolled, setIsScrolled] = useState(false);
  const [scrollY, setScrollY] = useState(0);

  // Mobile menu state
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Intersection Observer for scroll animations & count-up trigger
  const [isVisibleMap, setIsVisibleMap] = useState({});
  const [statsCount, setStatsCount] = useState({ parcels: 0, routes: 0, cities: 0, rate: 0 });
  const hasAnimatedStats = useRef(false);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      setScrollY(currentScrollY);
      setIsScrolled(currentScrollY > 60);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Intersection Observer setup for element scroll reveals
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const sectionId = entry.target.getAttribute('data-observe-id');
            if (sectionId) {
              setIsVisibleMap((prev) => ({ ...prev, [sectionId]: true }));
            }

            // Trigger stats count-up animation when stats section is visible
            if (sectionId === 'stats-bar' && !hasAnimatedStats.current) {
              hasAnimatedStats.current = true;
              animateCountUp();
            }
          }
        });
      },
      { threshold: 0.15 }
    );

    const elements = document.querySelectorAll('[data-observe-id]');
    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  const animateCountUp = () => {
    const duration = 2000;
    const start = performance.now();

    const targets = { parcels: 10000, routes: 50, cities: 12, rate: 99.4 };

    const updateCounts = (currentTime) => {
      const elapsed = currentTime - start;
      const progress = Math.min(elapsed / duration, 1);
      const easeProgress = 1 - (1 - progress) * (1 - progress);

      setStatsCount({
        parcels: Math.floor(targets.parcels * easeProgress),
        routes: Math.floor(targets.routes * easeProgress),
        cities: Math.floor(targets.cities * easeProgress),
        rate: (targets.rate * easeProgress).toFixed(1),
      });

      if (progress < 1) {
        requestAnimationFrame(updateCounts);
      }
    };

    requestAnimationFrame(updateCounts);
  };

  return (
    <div className="home">
      {/* 0. BRANDED PAGE LOADER */}
      <PageLoader />

      {/* 1. STICKY NAVBAR WITH ENTRANCE ANIMATION */}
      <nav className={`home-nav ${isScrolled ? 'home-nav--scrolled' : ''}`}>
        <div className="home-nav-inner">
          <Link to="/" className="home-nav-brand">
            <div className="home-nav-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 6v6M15 6v6M2 12h19.6M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H6c-1.1 0-2.1.8-2.4 1.8l-1.4 5c-.1.4-.2.8-.2 1.2 0 .4.1.8.2 1.2.3 1.1.8 2.8.8 2.8h3" />
                <circle cx="7" cy="18" r="2" />
                <circle cx="17" cy="18" r="2" />
              </svg>
            </div>
            <span className="home-nav-brand-text">GoThrough</span>
          </Link>

          <div className="home-nav-center">
            <a href="#how-it-works" className="home-nav-link">
              <span>How It Works</span>
            </a>
            <a href="#why-gothrough" className="home-nav-link">
              <span>Why Us</span>
            </a>
            <a href="#operators" className="home-nav-link">
              <span>For Operators</span>
            </a>
            <a href="#routes" className="home-nav-link">
              <span>Routes</span>
            </a>
            {user ? (
              <Link to={getDashboardPath(user.role)} className="home-nav-link">
                <span>Track Parcel</span>
              </Link>
            ) : (
              <Link to="/login" className="home-nav-link">
                <span>Track Parcel</span>
              </Link>
            )}
          </div>

          <div className="home-nav-actions">
            {user ? (
              <Link to={getDashboardPath(user.role)} className="home-nav-btn home-nav-btn--primary">
                Dashboard →
              </Link>
            ) : (
              <>
                <Link to="/login" className="home-nav-btn home-nav-btn--secondary">
                  Log In
                </Link>
                <Link to="/register" className="home-nav-btn home-nav-btn--primary">
                  Get Started
                </Link>
              </>
            )}

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              className="home-hamburger-btn"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle navigation menu"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                {isMobileMenuOpen ? (
                  <path d="M18 6L6 18M6 6l12 12" />
                ) : (
                  <path d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Slide-in Drawer Menu */}
        {isMobileMenuOpen && (
          <div className="home-mobile-drawer">
            <a href="#how-it-works" onClick={() => setIsMobileMenuOpen(false)}>How It Works</a>
            <a href="#why-gothrough" onClick={() => setIsMobileMenuOpen(false)}>Why Us</a>
            <a href="#operators" onClick={() => setIsMobileMenuOpen(false)}>For Operators</a>
            <a href="#routes" onClick={() => setIsMobileMenuOpen(false)}>Routes</a>
            {user ? (
              <Link to={getDashboardPath(user.role)} onClick={() => setIsMobileMenuOpen(false)}>Track Parcel</Link>
            ) : (
              <Link to="/login" onClick={() => setIsMobileMenuOpen(false)}>Track Parcel</Link>
            )}
          </div>
        )}
      </nav>

      {/* 2. HERO SECTION WITH STAGGERED ENTRANCE & LOGISTICS TRUST SIGNALS */}
      <section className="home-hero">
        <div className="home-hero-content">
          <div className="home-hero-badge hero-reveal-1">
            🚌 India's First Bus-Based Parcel Delivery Network
          </div>
          <h1 className="home-hero-title hero-reveal-2">
            Ship parcels faster on<br />
            <span className="home-hero-accent">bus routes you trust</span>
          </h1>
          <p className="home-hero-desc hero-reveal-3">
            GoThrough connects senders with scheduled bus operators for affordable, 
            same-day parcel transport — leveraging available luggage capacity without extra trucks.
          </p>
          <div className="home-hero-actions hero-reveal-4">
            <Link to="/register" className="home-hero-btn home-hero-btn--primary home-hero-btn--lg">
              Start Shipping Free
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12"/>
                <polyline points="12 5 19 12 12 19"/>
              </svg>
            </Link>
            <Link to="/login" className="home-hero-btn home-hero-btn--secondary home-hero-btn--lg">
              Log In to Account
            </Link>
          </div>

          {/* LOGISTICS TRUST BADGES (DELHIVERY / PORTER STYLE) */}
          <div className="home-trust-badges hero-reveal-5">
            <div className="home-trust-badge">
              <span>🛡️ Verified Bus Drivers</span>
            </div>
            <div className="home-trust-badge">
              <span>🔒 4-Digit OTP Handover</span>
            </div>
            <div className="home-trust-badge">
              <span>📍 Live Stop Updates</span>
            </div>
            <div className="home-trust-badge">
              <span>⚡ Same-Day Transit</span>
            </div>
          </div>
        </div>

        {/* 3D SCENE WITH IDLE MOTION & LIVE TRACKING CARD */}
        <div className="home-hero-visual" data-observe-id="tracking-card">
          <Hero3D />

          <div className={`home-hero-card ${isVisibleMap['tracking-card'] ? 'is-visible' : ''}`}>
            <div className="home-hero-card-header">
              <span className="home-hero-card-dot home-hero-card-dot--green"></span>
              <span className="home-hero-card-label">Live Shipment Tracking</span>
            </div>
            <div className="home-hero-card-route">
              <div className="home-hero-card-city">
                <span className="home-hero-card-city-code">AHM</span>
                <span className="home-hero-card-city-name">Ahmedabad</span>
              </div>
              <div className="home-hero-card-line">
                <svg width="90" height="12" viewBox="0 0 90 12">
                  <line
                    x1="4"
                    y1="6"
                    x2="78"
                    y2="6"
                    stroke="#ea580c"
                    strokeWidth="3"
                    strokeDasharray="6 4"
                    className={`animated-route-line ${isVisibleMap['tracking-card'] ? 'draw-line' : ''}`}
                  />
                  <circle cx="82" cy="6" r="4" fill="#d35400" />
                </svg>
              </div>
              <div className="home-hero-card-city">
                <span className="home-hero-card-city-code">MUM</span>
                <span className="home-hero-card-city-name">Mumbai</span>
              </div>
            </div>
            <div className="home-hero-card-info">
              <span>📦 2.5 kg Parcel</span>
              <span>⏱ Est. 6h 30m</span>
              <span className="home-hero-card-fare">₹120</span>
            </div>
          </div>
        </div>
      </section>

      {/* TRACKING DOTTED LINE MOTIF DIVIDER */}
      <div className="route-divider-motif">
        <svg width="100%" height="24" viewBox="0 0 1200 24" preserveAspectRatio="none">
          <path d="M0 12 Q300 24 600 12 T1200 12" fill="none" stroke="#ea580c" strokeWidth="2" strokeDasharray="6 6" opacity="0.3" />
        </svg>
      </div>

      {/* 4. "HOW IT WORKS" SECTION WITH STAGGERED FADE & ICON BOUNCE */}
      <section id="how-it-works" className="home-section home-section--works" data-observe-id="how-it-works">
        <div className="home-section-inner">
          <div className="home-section-header">
            <span className="home-section-tag">Simple Process</span>
            <h2 className="home-section-title">How GoThrough Works in 4 Steps</h2>
            <p className="home-section-desc">From booking to OTP verification at delivery — simple, transparent, and fast.</p>
          </div>

          <div className={`home-steps-grid ${isVisibleMap['how-it-works'] ? 'is-visible' : ''}`}>
            <div className="home-step-card">
              <div className="home-step-num">01</div>
              <div className="home-step-icon">📍</div>
              <h3 className="home-step-title">Book a Route</h3>
              <p className="home-step-desc">Select pickup and drop bus stops, journey date, and parcel weight online.</p>
            </div>

            <div className="home-step-card">
              <div className="home-step-num">02</div>
              <div className="home-step-icon">🚌</div>
              <h3 className="home-step-title">Hand Over at Stop</h3>
              <p className="home-step-desc">Meet the assigned bus driver at departure time. Pay online or via cash at handover.</p>
            </div>

            <div className="home-step-card">
              <div className="home-step-num">03</div>
              <div className="home-step-icon">📲</div>
              <h3 className="home-step-title">Track Live Progress</h3>
              <p className="home-step-desc">Monitor live stop arrival updates and driver status changes in real time.</p>
            </div>

            <div className="home-step-card">
              <div className="home-step-num">04</div>
              <div className="home-step-icon">✅</div>
              <h3 className="home-step-title">Same-Day Pickup</h3>
              <p className="home-step-desc">Receiver shares a secure 4-digit OTP with the driver to safely claim the parcel.</p>
            </div>
          </div>
        </div>
      </section>

      {/* TRACKING DOTTED LINE MOTIF DIVIDER */}
      <div className="route-divider-motif">
        <svg width="100%" height="24" viewBox="0 0 1200 24" preserveAspectRatio="none">
          <path d="M0 12 Q300 0 600 12 T1200 12" fill="none" stroke="#38bdf8" strokeWidth="2" strokeDasharray="6 6" opacity="0.25" />
        </svg>
      </div>

      {/* 5. "WHY GOTHROUGH" BENEFITS GRID WITH IDLE PULSE */}
      <section id="why-gothrough" className="home-section home-section--why" data-observe-id="why-us">
        <div className="home-section-inner">
          <div className="home-section-header">
            <span className="home-section-tag">Key Benefits</span>
            <h2 className="home-section-title">Why Choose Bus-Based Parcel Shipping?</h2>
            <p className="home-section-desc">By utilizing existing daily scheduled buses, we deliver unprecedented speed and savings.</p>
          </div>

          <div className={`home-benefits-grid ${isVisibleMap['why-us'] ? 'is-visible' : ''}`}>
            <div className="home-benefit-card">
              <div className="home-benefit-icon idle-pulse">⚡</div>
              <h3 className="home-benefit-title">60% Faster Delivery</h3>
              <p className="home-benefit-desc">Parcels depart on the next scheduled bus ride without waiting for warehouse aggregators.</p>
            </div>

            <div className="home-benefit-card">
              <div className="home-benefit-icon idle-pulse">💰</div>
              <h3 className="home-benefit-title">60% Lower Cost</h3>
              <p className="home-benefit-desc">We utilize spare luggage capacity on buses already running — zero redundant transport costs.</p>
            </div>

            <div className="home-benefit-card">
              <div className="home-benefit-icon idle-pulse">🌱</div>
              <h3 className="home-benefit-title">Eco-Friendly Transit</h3>
              <p className="home-benefit-desc">Zero extra carbon emissions because no new delivery vans are added to highway traffic.</p>
            </div>

            <div className="home-benefit-card">
              <div className="home-benefit-icon idle-pulse">🔒</div>
              <h3 className="home-benefit-title">OTP Secure Handover</h3>
              <p className="home-benefit-desc">Parcels are only handed over after the receiver verifies a 4-digit security OTP with the driver.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. "FOR BUS OPERATORS" SIDE SLIDE-IN SECTION */}
      <section id="operators" className="home-section home-section--operators" data-observe-id="operators-sec">
        <div className="home-section-inner">
          <div className={`home-operator-card slide-from-side ${isVisibleMap['operators-sec'] ? 'is-visible' : ''}`}>
            <div className="home-operator-content">
              <span className="home-operator-badge">💼 For Bus Operators</span>
              <h2 className="home-operator-title">Turn Empty Luggage Space Into Extra Income</h2>
              <p className="home-operator-desc">
                Monetize unused luggage trunk capacity on your existing scheduled bus journeys. 
                Manage fleet registrations, driver assignments, and track daily parcel revenue effortlessly.
              </p>
              <Link to="/register" className="home-hero-btn home-hero-btn--primary btn-operator-glow">
                Register as Bus Operator →
              </Link>
            </div>
            <div className="home-operator-visual">
              <div className="home-operator-stat-pill">
                <span>📈 Extra Revenue / Journey</span>
                <strong>+ ₹800 – ₹2,500</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. STATS TRUST BAR WITH ICON POP-IN */}
      <section className="home-stats-bar" data-observe-id="stats-bar">
        <div className="home-stats-inner">
          <div className="home-stat-item">
            <div className={`home-stat-icon ${isVisibleMap['stats-bar'] ? 'pop-in' : ''}`}>📦</div>
            <div className="home-stat-num">{statsCount.parcels.toLocaleString()}+</div>
            <div className="home-stat-label">Parcels Handled</div>
          </div>
          <div className="home-stat-item">
            <div className={`home-stat-icon ${isVisibleMap['stats-bar'] ? 'pop-in' : ''}`}>🚌</div>
            <div className="home-stat-num">{statsCount.routes}+</div>
            <div className="home-stat-label">Active Bus Routes</div>
          </div>
          <div className="home-stat-item">
            <div className={`home-stat-icon ${isVisibleMap['stats-bar'] ? 'pop-in' : ''}`}>🏙️</div>
            <div className="home-stat-num">{statsCount.cities}</div>
            <div className="home-stat-label">Major Cities Connected</div>
          </div>
          <div className="home-stat-item">
            <div className={`home-stat-icon ${isVisibleMap['stats-bar'] ? 'pop-in' : ''}`}>🛡️</div>
            <div className="home-stat-num">{statsCount.rate}%</div>
            <div className="home-stat-label">On-Time Safe Delivery</div>
          </div>
        </div>
      </section>

      {/* 8. REAL-LIFE EXAMPLE STORY CARD */}
      <section className="home-section home-section--story" data-observe-id="story-sec">
        <div className="home-section-inner">
          <div className="home-section-header">
            <span className="home-section-tag">Real Story</span>
            <h2 className="home-section-title">See How GoThrough Helps Real People</h2>
          </div>

          <div className={`home-story-card ${isVisibleMap['story-sec'] ? 'is-visible' : ''}`}>
            <div className="home-story-quote">“</div>
            <div className="home-story-body">
              <p className="home-story-text">
                “Rahul in Ahmedabad needed to send urgent legal documents to his sister in Surat for a land registration at 2:00 PM. 
                Traditional couriers quoted 24 hours. Using GoThrough, Rahul booked a 8:00 AM departing bus from Geeta Mandir. 
                His sister verified the OTP and picked up the documents at Surat station at 12:30 PM — right on time!”
              </p>

              {/* Story Timeline Milestones */}
              <div className="home-story-timeline">
                <div className="home-story-dot-item">
                  <span className="home-story-dot"></span>
                  <span>8:00 AM • Handover Geeta Mandir</span>
                </div>
                <div className="home-story-dot-item">
                  <span className="home-story-dot"></span>
                  <span>10:30 AM • In-Transit Vadodara Stop</span>
                </div>
                <div className="home-story-dot-item">
                  <span className="home-story-dot"></span>
                  <span>12:30 PM • Delivered Surat Station (OTP Verified)</span>
                </div>
              </div>

              <div className="home-story-author">
                <strong>Rahul M.</strong> — Sender from Ahmedabad
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9. ROUTE SHOWCASE WITH ARROW MICRO-INTERACTION */}
      <section id="routes" className="home-section home-section--routes" data-observe-id="routes-sec">
        <div className="home-section-inner">
          <div className="home-section-header">
            <span className="home-section-tag">Popular Routes</span>
            <h2 className="home-section-title">Daily Intercity Parcel Routes</h2>
            <p className="home-section-desc">Frequent buses connecting major commercial hubs daily.</p>
          </div>

          <div className={`home-routes-grid ${isVisibleMap['routes-sec'] ? 'is-visible' : ''}`}>
            <div className="home-route-card">
              <div className="home-route-cities">
                <span>Ahmedabad</span>
                <span className="home-route-arrow">➔</span>
                <span>Surat</span>
              </div>
              <div className="home-route-meta">
                <span>⏱ Est. 4h 30m</span>
                <span>🚌 Multiple Daily Buses</span>
              </div>
            </div>

            <div className="home-route-card">
              <div className="home-route-cities">
                <span>Ahmedabad</span>
                <span className="home-route-arrow">➔</span>
                <span>Rajkot</span>
              </div>
              <div className="home-route-meta">
                <span>⏱ Est. 4h 00m</span>
                <span>🚌 Multiple Daily Buses</span>
              </div>
            </div>

            <div className="home-route-card">
              <div className="home-route-cities">
                <span>Vadodara</span>
                <span className="home-route-arrow">➔</span>
                <span>Mumbai</span>
              </div>
              <div className="home-route-meta">
                <span>⏱ Est. 7h 15m</span>
                <span>🚌 Express Night & Day Buses</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. FINAL CTA BANNER WITH CONTINUOUS PULSE GLOW */}
      <section className="home-cta-banner" data-observe-id="cta-sec">
        <div className={`home-cta-inner ${isVisibleMap['cta-sec'] ? 'is-visible' : ''}`}>
          <h2 className="home-cta-title">Ready to Ship Parcels Faster & Cheaper?</h2>
          <p className="home-cta-desc">Join thousands of customers and bus operators leveraging smart intercity bus routes.</p>
          <Link to="/register" className="home-hero-btn home-hero-btn--primary home-hero-btn--lg btn-pulse-glow">
            Get Started Free →
          </Link>
        </div>
      </section>

      {/* 11. MULTI-COLUMN FOOTER */}
      <footer className="home-footer">
        <div className="home-footer-inner">
          {/* Column 1: Brand */}
          <div className="home-footer-col home-footer-col--brand">
            <div className="home-nav-brand">
              <div className="home-nav-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 6v6M15 6v6M2 12h19.6M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H6c-1.1 0-2.1.8-2.4 1.8l-1.4 5c-.1.4-.2.8-.2 1.2 0 .4.1.8.2 1.2.3 1.1.8 2.8.8 2.8h3" />
                  <circle cx="7" cy="18" r="2" />
                  <circle cx="17" cy="18" r="2" />
                </svg>
              </div>
              <span className="home-nav-brand-text">GoThrough</span>
            </div>
            <p className="home-footer-tagline">
              India's premier bus-based intercity parcel delivery network. Fast, affordable, and eco-friendly.
            </p>
          </div>

          {/* Column 2: Quick Links */}
          <div className="home-footer-col">
            <h4 className="home-footer-heading">Platform</h4>
            <a href="#how-it-works">How It Works</a>
            <a href="#why-gothrough">Why Choose Us</a>
            <a href="#routes">Popular Routes</a>
          </div>

          {/* Column 3: Roles */}
          <div className="home-footer-col">
            <h4 className="home-footer-heading">Portals</h4>
            <Link to="/login">Customer Login</Link>
            <Link to="/login">Driver Console</Link>
            <a href="#operators">Bus Operators</a>
          </div>

          {/* Column 4: Account */}
          <div className="home-footer-col">
            <h4 className="home-footer-heading">Get Started</h4>
            <Link to="/register">Create Account</Link>
            <Link to="/login">Sign In</Link>
          </div>
        </div>

        <div className="home-footer-bottom">
          <p>© 2026 GoThrough Parcel Delivery Network. Built for modern intercity logistics.</p>
        </div>
      </footer>
    </div>
  );
}
