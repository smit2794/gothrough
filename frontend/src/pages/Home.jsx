import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

import { Navbar } from '../components/bus/Navbar';
import { HeroSection } from '../components/bus/HeroSection';
import { ProcessSection } from '../components/bus/ProcessSection';
import { LiveDeparturesSection } from '../components/bus/LiveDeparturesSection';
import { PricingSection } from '../components/bus/PricingSection';
import { StatsBanner } from '../components/bus/StatsBanner';
import { PartnersSection } from '../components/bus/PartnersSection';
import { Footer } from '../components/bus/Footer';

// Modals
import { PartnerDriverModal } from '../components/bus/PartnerDriverModal';
import { AboutModal } from '../components/bus/AboutModal';

export default function Home() {
  const navigate = useNavigate();
  const { user, getDashboardPath } = useAuth();

  const [buses, setBuses] = useState([]);
  const [loadingBuses, setLoadingBuses] = useState(true);
  const [activeSection] = useState('home');

  // Modals state
  const [isPartnerOpen, setIsPartnerOpen] = useState(false);
  const [partnerType, setPartnerType] = useState('operator');

  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [aboutTopic, setAboutTopic] = useState('About GoThrough');

  // Fetch real scheduled buses on mount
  useEffect(() => {
    const fetchBuses = async () => {
      setLoadingBuses(true);
      try {
        const res = await api.get('/bus/available');
        setBuses(res.data.buses || []);
      } catch (err) {
        console.error('Failed to load available buses:', err);
      } finally {
        setLoadingBuses(false);
      }
    };
    fetchBuses();
  }, []);

  // Extract unique place names dynamically across loaded buses for autocomplete
  const availablePlaces = useMemo(() => {
    const set = new Set();
    buses.forEach((b) => {
      b.stops?.forEach((s) => {
        if (s.placeName) set.add(s.placeName.trim());
      });
    });
    return Array.from(set).sort();
  }, [buses]);

  // Track Parcel Click Handler
  const handleTrackParcelClick = () => {
    if (!user) {
      navigate('/login');
    } else if (user.role === 'customer') {
      navigate('/customer/my-bookings');
    } else {
      navigate(getDashboardPath(user.role));
    }
  };

  // Bus Search Handler
  const handleSearchRoutes = async (origin, destination) => {
    if (user && user.role === 'customer') {
      // Logged in customer -> navigate to Customer Dashboard with pre-filled search state
      navigate('/customer/dashboard', { state: { from: origin, to: destination } });
    } else {
      // Public visitor -> query backend for matching place and filter live departures
      const term = origin || destination || '';
      setLoadingBuses(true);
      try {
        const params = term ? { place: term } : {};
        const res = await api.get('/bus/available', { params });
        let result = res.data.buses || [];

        if (origin && destination) {
          const fromLower = origin.toLowerCase();
          const toLower = destination.toLowerCase();
          result = result.filter(
            (b) =>
              b.stops?.some((s) => s.placeName.toLowerCase().includes(fromLower)) &&
              b.stops?.some((s) => s.placeName.toLowerCase().includes(toLower))
          );
        }
        setBuses(result);
      } catch (err) {
        console.error('Failed to search buses:', err);
      } finally {
        setLoadingBuses(false);
      }

      // Smooth scroll to live departures section to show search results
      const depEl = document.getElementById('departures');
      if (depEl) depEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Book Space Action on Bus Card
  const handleBookSpace = (busId) => {
    if (busId) {
      navigate(`/customer/bus/${busId}`);
    } else {
      navigate('/login');
    }
  };

  const handleBookFromEstimate = () => {
    if (!user) {
      navigate('/login');
    } else if (user.role === 'customer') {
      navigate('/customer/dashboard');
    } else {
      navigate(getDashboardPath(user.role));
    }
  };

  const handleProcessStepClick = (stepNumber) => {
    if (stepNumber === 1) {
      const heroForm = document.getElementById('origin-input');
      if (heroForm) heroForm.focus();
    } else if (stepNumber === 2) {
      setAboutTopic('Terminal Drop-Off Guidelines');
      setIsAboutOpen(true);
    } else if (stepNumber === 3) {
      handleTrackParcelClick();
    } else if (stepNumber === 4) {
      setAboutTopic('Recipient Pickup & OTP Verification');
      setIsAboutOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf7f2] flex flex-col selection:bg-[#c05621]/20 selection:text-[#9c4215]">
      
      {/* Top Sticky Navigation */}
      <Navbar
        onOpenTrack={handleTrackParcelClick}
        onOpenRoutes={() => {
          if (user && user.role === 'customer') {
            navigate('/customer/dashboard');
          } else {
            const depEl = document.getElementById('departures');
            if (depEl) depEl.scrollIntoView({ behavior: 'smooth' });
          }
        }}
        onOpenAbout={() => {
          setAboutTopic('About GoThrough');
          setIsAboutOpen(true);
        }}
        onOpenAuth={(mode) => {
          navigate(mode === 'signup' ? '/register' : '/login');
        }}
        onOpenPartner={(type) => {
          setPartnerType(type);
          setIsPartnerOpen(true);
        }}
        activeSection={activeSection}
      />

      {/* Main Content Sections */}
      <main className="flex-grow">
        {/* 1. Hero Section */}
        <HeroSection
          onSearchRoutes={handleSearchRoutes}
          onTrackClick={handleTrackParcelClick}
          availablePlaces={availablePlaces}
        />

        {/* 2. Process Section */}
        <ProcessSection onStepClick={handleProcessStepClick} />

        {/* 3. Live Departures Section (Real MongoDB Data) */}
        <LiveDeparturesSection
          buses={buses}
          loading={loadingBuses}
          onBookSpace={handleBookSpace}
          onViewAllRoutes={() => {
            if (user && user.role === 'customer') {
              navigate('/customer/dashboard');
            } else {
              navigate('/login');
            }
          }}
        />

        {/* 4. Pricing Section & Estimator */}
        <PricingSection onBookEstimated={handleBookFromEstimate} />

        {/* 5. Stats Banner */}
        <StatsBanner />

        {/* 6. Bus Operators & Local Drivers Section */}
        <PartnersSection
          onPartnerClick={(type) => {
            setPartnerType(type);
            setIsPartnerOpen(true);
          }}
        />
      </main>

      {/* Footer */}
      <Footer
        onOpenAbout={() => {
          setAboutTopic('About GoThrough');
          setIsAboutOpen(true);
        }}
        onOpenLegal={(topic) => {
          setAboutTopic(topic);
          setIsAboutOpen(true);
        }}
        onOpenHowItWorks={() => {
          setAboutTopic('How GoThrough Logistics Works');
          setIsAboutOpen(true);
        }}
        onOpenPricing={() => {
          const pricingEl = document.getElementById('pricing');
          if (pricingEl) {
            pricingEl.scrollIntoView({ behavior: 'smooth' });
          }
        }}
      />

      {/* Modals */}
      <PartnerDriverModal
        isOpen={isPartnerOpen}
        onClose={() => setIsPartnerOpen(false)}
        initialType={partnerType}
      />

      <AboutModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
        topic={aboutTopic}
      />

    </div>
  );
}
