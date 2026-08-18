import { ArrowRight, Weight, Tag, Bus as BusIcon, Clock } from 'lucide-react';

export function LiveDeparturesSection({
  buses = [],
  loading = false,
  onBookSpace,
  onViewAllRoutes,
}) {
  const displayBuses = buses.slice(0, 6);

  const calculateFareEstimate = (stops = []) => {
    if (!stops || stops.length < 2) return 120;
    const totalDist = Math.abs(
      (stops[stops.length - 1]?.distanceFromStartKm || 50) - (stops[0]?.distanceFromStartKm || 0)
    );
    return Math.max(50, Math.round(totalDist * 1.5));
  };

  return (
    <section id="departures" className="py-20 bg-[#faf7f2] relative border-t border-[#ebdccb]/30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
          <div>
            <h2 className="font-serif-editorial text-3xl sm:text-4xl text-[#231f20] font-normal tracking-tight mb-2">
              Live Departures
            </h2>
            <p className="text-[#6b625b] text-sm font-normal">
              Scheduled intercity buses with available cargo hold capacity.
            </p>
          </div>

          <button
            id="view-all-routes-link-btn"
            onClick={onViewAllRoutes}
            className="group inline-flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-[#b85d19] hover:text-[#9e4a0e] transition-colors cursor-pointer self-start sm:self-auto"
          >
            VIEW ALL ROUTES
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
          </button>
        </div>

        {/* Live Departure Cards Grid */}
        {loading ? (
          <div className="text-center py-12 bg-white/70 rounded-3xl border border-[#ebdccb]">
            <div className="w-8 h-8 border-2 border-[#b85d19] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs font-semibold text-[#71655a]">Loading live bus departures…</p>
          </div>
        ) : displayBuses.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl border border-[#ebdccb] p-8">
            <BusIcon className="w-10 h-10 text-[#c9baaa] mx-auto mb-3" />
            <h3 className="font-serif-editorial text-xl font-medium text-[#231f20] mb-1">
              No Bus Departures Found
            </h3>
            <p className="text-xs text-[#71655a] max-w-sm mx-auto mb-4">
              There are currently no active bus routes matching your criteria. Check back soon or view all available routes.
            </p>
            <button
              onClick={onViewAllRoutes}
              className="text-xs font-bold uppercase tracking-wider text-[#b85d19] underline cursor-pointer"
            >
              Browse All Routes
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {displayBuses.map((bus) => {
              const originStop = bus.stops?.[0]?.placeName || 'Origin';
              const originTime = bus.stops?.[0]?.time || 'Today';
              const destStop = bus.stops?.[bus.stops.length - 1]?.placeName || 'Destination';
              const fare = calculateFareEstimate(bus.stops);
              const capacity = bus.parcelCapacityKg || 50;

              return (
                <div
                  key={bus._id}
                  className="bg-white rounded-2xl p-6 border border-[#e8dcd0] shadow-[0_4px_20px_-4px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_30px_-6px_rgba(139,94,60,0.12)] hover:border-[#cfa784] transition-all duration-300 flex flex-col justify-between"
                >
                  <div>
                    {/* Header Row */}
                    <div className="flex items-center justify-between mb-6">
                      <span className="font-mono text-sm font-bold text-[#231f20] bg-[#faf7f2] px-2.5 py-1 rounded-md border border-[#ebdccb]">
                        #{bus.busNumber}
                      </span>
                      
                      <span className="bg-[#b85d19] text-white text-[11px] font-semibold px-3 py-1 rounded-full shadow-2xs flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {originTime}
                      </span>
                    </div>

                    {/* Timeline Route Visual */}
                    <div className="space-y-4 mb-8 relative pl-1">
                      {/* Origin */}
                      <div className="flex items-center gap-3">
                        <div className="w-2.5 h-2.5 rounded-full bg-[#a89c8f] ring-4 ring-[#f4eee3] flex-shrink-0" />
                        <span className="text-sm font-semibold text-[#231f20]">
                          {originStop}
                        </span>
                      </div>

                      {/* Vertical connecting line */}
                      <div className="w-[2px] h-6 bg-[#e4d6c4] ml-[4px] -my-1" />

                      {/* Destination */}
                      <div className="flex items-center gap-3">
                        <div className="w-2.5 h-2.5 rounded-full bg-[#b85d19] ring-4 ring-[#faebd7] flex-shrink-0" />
                        <span className="text-sm font-semibold text-[#231f20]">
                          {destStop}
                        </span>
                      </div>
                    </div>

                    {/* Specs Row: Capacity + Price */}
                    <div className="flex items-center justify-between text-xs text-[#71655a] pt-4 border-t border-[#f4ece1] mb-6">
                      <div className="flex items-center gap-1.5">
                        <Weight className="w-4 h-4 text-[#9c8e80]" />
                        <span>{capacity}kg max</span>
                      </div>

                      <div className="flex items-center gap-1.5 font-medium text-[#3b342e]">
                        <Tag className="w-4 h-4 text-[#9c8e80]" />
                        <span>From ₹{fare}</span>
                      </div>
                    </div>
                  </div>

                  {/* Book Space Button */}
                  <button
                    id={`book-space-btn-${bus.busNumber.toLowerCase()}`}
                    type="button"
                    onClick={() => onBookSpace(bus._id)}
                    className="w-full py-3 px-4 bg-[#faf7f2] hover:bg-[#b85d19] text-[#4a423d] hover:text-white border border-[#e2d6c6] hover:border-[#b85d19] rounded-xl text-xs font-bold tracking-wider uppercase transition-all duration-200 cursor-pointer shadow-2xs hover:shadow text-center active:scale-[0.98]"
                  >
                    BOOK SPACE
                  </button>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </section>
  );
}
