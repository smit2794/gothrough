import { useState, useMemo, useEffect } from 'react';
import { X, Bus, MapPin, Tag, Weight, Clock, ArrowRight } from 'lucide-react';
import { INITIAL_ROUTES } from '../../data/mockData';

export function RouteSearchModal({
  isOpen,
  onClose,
  initialOrigin = '',
  initialDestination = '',
  onSelectRoute,
}) {
  const [originFilter, setOriginFilter] = useState(initialOrigin);
  const [destFilter, setDestFilter] = useState(initialDestination);
  const [maxPriceFilter, setMaxPriceFilter] = useState(300);
  const [minCapacityFilter, setMinCapacityFilter] = useState(5);

  useEffect(() => {
    if (initialOrigin) setOriginFilter(initialOrigin);
    if (initialDestination) setDestFilter(initialDestination);
  }, [initialOrigin, initialDestination]);

  const filteredRoutes = useMemo(() => {
    return INITIAL_ROUTES.filter((r) => {
      const matchOrigin = !originFilter || r.origin.toLowerCase().includes(originFilter.toLowerCase());
      const matchDest = !destFilter || r.destination.toLowerCase().includes(destFilter.toLowerCase());
      const matchPrice = r.basePrice <= maxPriceFilter;
      const matchCap = r.availableKg >= minCapacityFilter;
      return matchOrigin && matchDest && matchPrice && matchCap;
    });
  }, [originFilter, destFilter, maxPriceFilter, minCapacityFilter]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#231f20]/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-[#faf7f2] rounded-3xl border border-[#ebdccb] shadow-2xl max-w-4xl w-full overflow-hidden text-[#231f20]">
        
        {/* Header */}
        <div className="bg-white px-6 py-5 border-b border-[#ebdccb] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#f4eee3] flex items-center justify-center text-[#b85d19] border border-[#e4d6c4]">
              <Bus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif-editorial text-xl font-medium text-[#231f20]">
                Intercity Bus Routes & Cargo Capacity
              </h3>
              <p className="text-xs text-[#71655a]">
                Explore live scheduled bus freight capacity across connected commercial hubs
              </p>
            </div>
          </div>

          <button
            id="close-route-search-modal-btn"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#f4eee3] hover:bg-[#ebdccb] text-[#554c43] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="bg-[#f7f2ea] p-5 border-b border-[#ebdccb]">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            
            {/* Origin input */}
            <div>
              <label 
                htmlFor="filter-origin-city-input"
                className="block text-[10px] font-bold uppercase tracking-wider text-[#8b8075] mb-1"
              >
                Origin City
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-[#9c8e80] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="filter-origin-city-input"
                  type="text"
                  placeholder="All Origins"
                  value={originFilter}
                  onChange={(e) => setOriginFilter(e.target.value)}
                  className="w-full pl-8 pr-2 py-2 bg-white text-xs text-[#231f20] border border-[#e2d6c6] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#b85d19]"
                />
              </div>
            </div>

            {/* Destination input */}
            <div>
              <label 
                htmlFor="filter-destination-city-input"
                className="block text-[10px] font-bold uppercase tracking-wider text-[#8b8075] mb-1"
              >
                Destination City
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-[#9c8e80] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="filter-destination-city-input"
                  type="text"
                  placeholder="All Destinations"
                  value={destFilter}
                  onChange={(e) => setDestFilter(e.target.value)}
                  className="w-full pl-8 pr-2 py-2 bg-white text-xs text-[#231f20] border border-[#e2d6c6] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#b85d19]"
                />
              </div>
            </div>

            {/* Max Fare Filter */}
            <div>
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-[#8b8075] mb-1">
                <label htmlFor="filter-max-price-slider">Max Base Fare</label>
                <span className="text-[#b85d19]">₹{maxPriceFilter}</span>
              </div>
              <input
                id="filter-max-price-slider"
                type="range"
                min="50"
                max="500"
                step="10"
                value={maxPriceFilter}
                onChange={(e) => setMaxPriceFilter(parseInt(e.target.value, 10))}
                className="w-full h-1.5 bg-[#e4d6c4] rounded-lg appearance-none cursor-pointer accent-[#b85d19]"
              />
            </div>

            {/* Min Capacity Filter */}
            <div>
              <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-[#8b8075] mb-1">
                <label htmlFor="filter-min-capacity-slider">Min Cargo Space</label>
                <span className="text-[#b85d19]">{minCapacityFilter} kg</span>
              </div>
              <input
                id="filter-min-capacity-slider"
                type="range"
                min="5"
                max="60"
                value={minCapacityFilter}
                onChange={(e) => setMinCapacityFilter(parseInt(e.target.value, 10))}
                className="w-full h-1.5 bg-[#e4d6c4] rounded-lg appearance-none cursor-pointer accent-[#b85d19]"
              />
            </div>

          </div>
        </div>

        {/* Routes List */}
        <div className="p-6 max-h-[60vh] overflow-y-auto space-y-4">
          {filteredRoutes.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-[#ebdccb]">
              <Bus className="w-10 h-10 text-[#c9baaa] mx-auto mb-2" />
              <p className="text-sm font-medium text-[#71655a]">No buses found matching your search filters.</p>
              <button
                type="button"
                onClick={() => {
                  setOriginFilter('');
                  setDestFilter('');
                  setMaxPriceFilter(300);
                  setMinCapacityFilter(5);
                }}
                className="mt-3 text-xs text-[#b85d19] underline font-bold cursor-pointer"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            filteredRoutes.map((route) => (
              <div
                key={route.id}
                className="bg-white rounded-2xl p-5 border border-[#ebdccb] hover:border-[#cfa784] shadow-xs hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                {/* Route specs */}
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-[#231f20] bg-[#faf7f2] px-2 py-0.5 rounded border border-[#ebdccb]">
                      #{route.busNumber}
                    </span>
                    <span className="text-xs font-semibold text-[#b85d19] bg-[#faebd7] px-2.5 py-0.5 rounded-full">
                      {route.departureRelative}
                    </span>
                    <span className="text-xs text-[#8b8075] hidden sm:inline">
                      • {route.operator}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-base font-semibold text-[#231f20]">
                    <span>{route.origin}</span>
                    <ArrowRight className="w-4 h-4 text-[#9c8e80]" />
                    <span>{route.destination}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#71655a]">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#9c8e80]" />
                      <span>{route.departureTime} (Takes {route.duration})</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Weight className="w-3.5 h-3.5 text-[#9c8e80]" />
                      <span>{route.availableKg}kg available</span>
                    </div>
                    <div className="flex items-center gap-1 text-[#3b342e] font-semibold">
                      <Tag className="w-3.5 h-3.5 text-[#9c8e80]" />
                      <span>From ₹{route.basePrice}</span>
                    </div>
                  </div>
                </div>

                {/* Book Space CTA */}
                <div className="flex-shrink-0 self-end md:self-center">
                  <button
                    id={`route-modal-book-${route.busNumber.toLowerCase()}`}
                    type="button"
                    onClick={() => {
                      onSelectRoute(route);
                      onClose();
                    }}
                    className="bg-[#b85d19] hover:bg-[#9e4a0e] text-white text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-xl shadow-xs hover:shadow transition-all cursor-pointer"
                  >
                    BOOK SPACE
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
}
