import { useState, useMemo } from 'react';
import { MapPin, Bus, Package, ArrowRight } from 'lucide-react';

export function HeroSection({
  onSearchRoutes,
  onTrackClick,
  availablePlaces = [],
}) {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [originSuggestions, setOriginSuggestions] = useState([]);
  const [destSuggestions, setDestSuggestions] = useState([]);

  // Use place names passed from database or default Indian bus stops
  const defaultPlaces = useMemo(() => {
    if (availablePlaces && availablePlaces.length > 0) return availablePlaces;
    return ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Mumbai', 'Pune', 'Delhi'];
  }, [availablePlaces]);

  const handleOriginChange = (val) => {
    setOrigin(val);
    if (val.trim().length > 0) {
      setOriginSuggestions(
        defaultPlaces.filter((c) => c.toLowerCase().includes(val.toLowerCase()) && c.toLowerCase() !== val.toLowerCase()).slice(0, 5)
      );
    } else {
      setOriginSuggestions([]);
    }
  };

  const handleDestChange = (val) => {
    setDestination(val);
    if (val.trim().length > 0) {
      setDestSuggestions(
        defaultPlaces.filter((c) => c.toLowerCase().includes(val.toLowerCase()) && c.toLowerCase() !== val.toLowerCase()).slice(0, 5)
      );
    } else {
      setDestSuggestions([]);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    onSearchRoutes(origin.trim(), destination.trim());
  };

  return (
    <section id="hero" className="relative pt-12 pb-20 overflow-hidden">
      {/* Sun-baked Sahara Desert Background Canvas & Atmospheric Lighting */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden -z-10">
        {/* Soft Desert Sky Gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#f8efe2] via-[#faeedc] to-[#faf7f2]" />

        {/* Ambient Warm Sun Glow */}
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[700px] h-[500px] bg-gradient-to-b from-[#f9d7a6]/50 via-[#f0bf7c]/25 to-transparent rounded-full blur-3xl opacity-70" />

        {/* Atmospheric Dunes Texture & Mirage Bus Graphic */}
        <div className="absolute inset-0 opacity-[0.38] mix-blend-multiply flex items-end justify-center">
          <svg
            className="w-full h-[520px] object-cover"
            viewBox="0 0 1440 480"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="none"
          >
            <path
              d="M0,192 C240,240 480,140 720,200 C960,260 1200,160 1440,210 L1440,480 L0,480 Z"
              fill="#ebd0b0"
              opacity="0.5"
            />
            <path
              d="M0,280 C320,210 640,320 960,260 C1280,200 1380,290 1440,310 L1440,480 L0,480 Z"
              fill="#e3bc94"
              opacity="0.65"
            />
            <path
              d="M0,360 C360,310 720,400 1080,340 C1260,310 1380,350 1440,370 L1440,480 L0,480 Z"
              fill="#d9a877"
              opacity="0.4"
            />
          </svg>
        </div>

        {/* Distant Coach Graphic on the Horizon */}
        <div className="absolute top-[170px] left-1/2 -translate-x-1/2 opacity-75 transform -scale-x-100 flex items-center justify-center">
          <div className="relative group">
            <div className="absolute -inset-4 bg-[#f3cb97]/30 blur-md rounded-full" />
            <div className="flex items-center gap-2 bg-[#8c6b4e]/20 backdrop-blur-[1px] p-2 rounded-xl border border-[#c49f78]/30">
              <Bus className="w-8 h-8 text-[#8c4c1e]/70" />
              <div className="h-0.5 w-16 bg-gradient-to-r from-[#8c4c1e]/40 to-transparent rounded-full" />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
        
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#f4eee3] border border-[#ebdccb] text-[#b85d19] text-xs font-bold uppercase tracking-wider mb-6">
          🚌 India's Premier Bus-Based Parcel Delivery Network
        </div>

        {/* Main Headline */}
        <h1 className="font-serif-editorial text-4xl sm:text-5xl md:text-6xl text-[#231f20] font-normal tracking-tight leading-[1.15] mb-5">
          Send Parcels Anywhere, Faster
        </h1>

        {/* Subtitle */}
        <p className="max-w-2xl mx-auto text-[#61574e] text-base sm:text-lg leading-relaxed mb-10 font-normal">
          Leverage existing scheduled bus networks for lightning-fast, affordable, same-day intercity parcel delivery — utilizing available luggage trunk space without extra trucks.
        </p>

        {/* Route Finder Card */}
        <div className="bg-white/95 backdrop-blur-md rounded-2xl p-4 sm:p-6 shadow-[0_12px_36px_-10px_rgba(139,94,60,0.12)] border border-[#ebdccb] max-w-3xl mx-auto mb-8 text-left transition-all hover:shadow-[0_18px_45px_-12px_rgba(139,94,60,0.18)]">
          <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row items-center gap-4">
            
            {/* Origin Input */}
            <div className="w-full md:w-5/12 relative">
              <label 
                htmlFor="origin-input"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-1.5"
              >
                ORIGIN
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#a89c8f]">
                  <MapPin className="w-4 h-4" />
                </div>
                <input
                  id="origin-input"
                  type="text"
                  placeholder="Enter City (e.g. Ahmedabad)"
                  value={origin}
                  onChange={(e) => handleOriginChange(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-[#faf8f5] hover:bg-[#f4efe8] focus:bg-white text-sm text-[#231f20] placeholder-[#a89c8f] border border-[#e2d6c6] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#b85d19]/40 focus:border-[#b85d19] transition-colors"
                />
              </div>

              {/* Origin Auto-complete suggestions */}
              {originSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-[#ebdccb] rounded-xl shadow-lg z-30 py-1 overflow-hidden">
                  {originSuggestions.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => {
                        setOrigin(city);
                        setOriginSuggestions([]);
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-[#4a423d] hover:bg-[#faf4ec] hover:text-[#b85d19] flex items-center gap-2 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#b85d19]" />
                      {city}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Destination Input */}
            <div className="w-full md:w-5/12 relative">
              <label 
                htmlFor="destination-input"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-1.5"
              >
                DESTINATION
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#a89c8f]">
                  <MapPin className="w-4 h-4" />
                </div>
                <input
                  id="destination-input"
                  type="text"
                  placeholder="Enter City (e.g. Surat)"
                  value={destination}
                  onChange={(e) => handleDestChange(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-[#faf8f5] hover:bg-[#f4efe8] focus:bg-white text-sm text-[#231f20] placeholder-[#a89c8f] border border-[#e2d6c6] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#b85d19]/40 focus:border-[#b85d19] transition-colors"
                />
              </div>

              {/* Destination Auto-complete suggestions */}
              {destSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-[#ebdccb] rounded-xl shadow-lg z-30 py-1 overflow-hidden">
                  {destSuggestions.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => {
                        setDestination(city);
                        setDestSuggestions([]);
                      }}
                      className="w-full text-left px-3 py-2 text-xs text-[#4a423d] hover:bg-[#faf4ec] hover:text-[#b85d19] flex items-center gap-2 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#b85d19]" />
                      {city}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Find Routes Button */}
            <div className="w-full md:w-auto self-end pt-2 md:pt-0">
              <button
                id="find-routes-btn"
                type="submit"
                className="w-full md:w-auto whitespace-nowrap bg-[#b85d19] hover:bg-[#9e4a0e] text-white font-semibold text-xs tracking-wider uppercase px-7 py-3 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer active:scale-95 flex items-center justify-center gap-2"
              >
                FIND ROUTES
              </button>
            </div>
          </form>
        </div>

        {/* Single Clear "Track Your Parcel" Button */}
        <div className="max-w-md mx-auto flex justify-center">
          <button
            id="hero-track-parcel-btn"
            type="button"
            onClick={onTrackClick}
            className="inline-flex items-center gap-2.5 px-6 py-3 bg-white/90 backdrop-blur-md border border-[#ebdccb] hover:border-[#b85d19] rounded-full shadow-2xs hover:shadow-md text-xs font-bold uppercase tracking-wider text-[#231f20] hover:text-[#b85d19] transition-all cursor-pointer group active:scale-95"
          >
            <Package className="w-4 h-4 text-[#b85d19] transition-transform group-hover:scale-110" />
            <span>Track Your Parcel</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#71655a] group-hover:text-[#b85d19] transition-transform group-hover:translate-x-1" />
          </button>
        </div>

      </div>
    </section>
  );
}
