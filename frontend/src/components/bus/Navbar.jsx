import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bus, Menu, X, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function Navbar({
  onOpenTrack,
  onOpenRoutes,
  onOpenAbout,
  onOpenAuth,
  activeSection,
}) {
  const { user, getDashboardPath } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#faf7f2]/90 backdrop-blur-md border-b border-[#ebdccb]/60 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Brand Logo */}
          <button 
            id="brand-logo-btn"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 text-left group focus:outline-none cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-[#b85d19] flex items-center justify-center text-white shadow-sm transition-transform group-hover:scale-105">
              <Bus className="w-5 h-5" strokeWidth={2.2} />
            </div>
            <div className="flex flex-col">
              <span className="font-serif-editorial font-bold text-2xl text-[#231f20] tracking-tight group-hover:text-[#b85d19] transition-colors">
                GoThrough
              </span>
              <span className="text-[10px] uppercase font-bold tracking-widest text-[#b85d19] -mt-1">
                Bus Parcel Network
              </span>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center space-x-9">
            <button
              id="nav-link-home"
              onClick={() => scrollToSection('hero')}
              className={`text-xs font-semibold tracking-widest uppercase transition-colors relative py-1 cursor-pointer ${
                activeSection === 'home'
                  ? 'text-[#b85d19]'
                  : 'text-[#6b625b] hover:text-[#231f20]'
              }`}
            >
              HOME
              {activeSection === 'home' && (
                <span className="absolute bottom-0 left-0 w-full h-[2px] bg-[#b85d19] rounded-full" />
              )}
            </button>

            <button
              id="nav-link-track"
              onClick={onOpenTrack}
              className="text-xs font-semibold tracking-widest uppercase text-[#6b625b] hover:text-[#b85d19] transition-colors cursor-pointer"
            >
              TRACK
            </button>

            <button
              id="nav-link-routes"
              onClick={onOpenRoutes}
              className="text-xs font-semibold tracking-widest uppercase text-[#6b625b] hover:text-[#b85d19] transition-colors cursor-pointer"
            >
              ROUTES
            </button>

            <button
              id="nav-link-about"
              onClick={onOpenAbout}
              className="text-xs font-semibold tracking-widest uppercase text-[#6b625b] hover:text-[#b85d19] transition-colors cursor-pointer"
            >
              ABOUT
            </button>
          </nav>

          {/* Auth CTA Buttons */}
          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <Link
                to={getDashboardPath(user.role)}
                className="bg-[#0f172a] hover:bg-[#1e293b] text-white text-xs font-bold uppercase tracking-wider px-5 py-2.5 rounded-xl shadow-sm hover:shadow transition-all duration-200 flex items-center gap-2"
              >
                Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  id="nav-login-btn"
                  to="/login"
                  className="text-sm font-medium text-[#4a423d] hover:text-[#b85d19] px-3 py-2 transition-colors cursor-pointer"
                >
                  Login
                </Link>

                <Link
                  id="nav-signup-btn"
                  to="/register"
                  className="bg-[#b85d19] hover:bg-[#9e4a0e] text-white text-xs font-bold uppercase tracking-wider px-5 py-2.5 rounded-xl shadow-sm hover:shadow transition-all duration-200 cursor-pointer active:scale-95 inline-block text-center"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="flex md:hidden items-center space-x-2">
            <button
              id="mobile-menu-toggle-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-[#4a423d] hover:text-[#231f20] hover:bg-[#f1ede4] transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#faf7f2] border-b border-[#ebdccb] px-5 py-6 space-y-4">
          <div className="flex flex-col space-y-3">
            <button
              onClick={() => scrollToSection('hero')}
              className="text-left py-2 font-medium text-sm text-[#b85d19] uppercase tracking-wider"
            >
              HOME
            </button>
            <button
              onClick={() => { setMobileMenuOpen(false); onOpenTrack(); }}
              className="text-left py-2 font-medium text-sm text-[#6b625b] hover:text-[#231f20] uppercase tracking-wider"
            >
              TRACK PARCEL
            </button>
            <button
              onClick={() => { setMobileMenuOpen(false); onOpenRoutes(); }}
              className="text-left py-2 font-medium text-sm text-[#6b625b] hover:text-[#231f20] uppercase tracking-wider"
            >
              VIEW ALL ROUTES
            </button>
            <button
              onClick={() => { setMobileMenuOpen(false); onOpenAbout(); }}
              className="text-left py-2 font-medium text-sm text-[#6b625b] hover:text-[#231f20] uppercase tracking-wider"
            >
              ABOUT GOTHROUGH
            </button>
          </div>

          <div className="pt-4 border-t border-[#ebdccb] flex flex-col space-y-3">
            {user ? (
              <Link
                to={getDashboardPath(user.role)}
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-2.5 bg-[#0f172a] text-white rounded-lg text-center text-sm font-semibold shadow-sm"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-2.5 border border-[#d6c7b2] rounded-lg text-center text-sm font-medium text-[#4a423d] inline-block"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-2.5 bg-[#b85d19] text-white rounded-lg text-center text-sm font-semibold shadow-sm inline-block"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
