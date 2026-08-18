import { useState } from 'react';
import { Check } from 'lucide-react';

export function PricingSection({ onBookEstimated }) {
  const [distanceType, setDistanceType] = useState('short');
  const [weightKg, setWeightKg] = useState(10);

  const calculatePrice = () => {
    let base = 100;
    let ratePerKg = 8;

    if (distanceType === 'medium') {
      base = 150;
      ratePerKg = 12;
    } else if (distanceType === 'long') {
      base = 220;
      ratePerKg = 16;
    }

    const total = base + weightKg * ratePerKg;
    return Math.round(total);
  };

  const currentFare = calculatePrice();

  const handleBookNow = () => {
    const distanceLabel =
      distanceType === 'short'
        ? 'Short Haul (Under 100 km)'
        : distanceType === 'medium'
        ? 'Medium Haul (100-300 km)'
        : 'Long Haul (300+ km)';

    onBookEstimated({
      distance: distanceLabel,
      weightKg,
      price: currentFare,
    });
  };

  return (
    <section id="pricing" className="py-24 bg-[#faf7f2] relative border-t border-[#ebdccb]/30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Left Column: Value Proposition */}
          <div className="lg:col-span-6 space-y-6">
            <h2 className="font-serif-editorial text-4xl sm:text-5xl text-[#231f20] font-normal tracking-tight leading-tight">
              Transparent Pricing
            </h2>

            <p className="text-[#685f56] text-base leading-relaxed">
              No hidden fees. Calculate your shipping cost instantly based on parcel size and intercity route distance.
            </p>

            <div className="space-y-4 pt-4">
              <div className="flex items-start gap-3.5">
                <div className="mt-0.5 text-[#b85d19] flex-shrink-0">
                  <Check className="w-5 h-5 stroke-[2.5]" />
                </div>
                <span className="text-sm font-medium text-[#3b3530]">
                  Up to 60% cheaper than traditional couriers
                </span>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="mt-0.5 text-[#b85d19] flex-shrink-0">
                  <Check className="w-5 h-5 stroke-[2.5]" />
                </div>
                <span className="text-sm font-medium text-[#3b3530]">
                  Same-day delivery on frequent regional bus journeys
                </span>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="mt-0.5 text-[#b85d19] flex-shrink-0">
                  <Check className="w-5 h-5 stroke-[2.5]" />
                </div>
                <span className="text-sm font-medium text-[#3b3530]">
                  Secure 4-digit OTP handover at pickup terminal
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Estimate Cost Card */}
          <div className="lg:col-span-6">
            <div className="bg-white rounded-3xl p-8 sm:p-10 border border-[#ebdccb] shadow-[0_12px_40px_-10px_rgba(139,94,60,0.08)] max-w-lg mx-auto lg:ml-auto">
              
              <h3 className="font-serif-editorial text-2xl text-[#231f20] font-medium mb-8">
                Estimate Cost
              </h3>

              {/* Distance Selector */}
              <div className="mb-7">
                <label 
                  htmlFor="distance-select"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-2.5"
                >
                  DISTANCE (APPROX.)
                </label>
                <div className="relative">
                  <select
                    id="distance-select"
                    value={distanceType}
                    onChange={(e) => setDistanceType(e.target.value)}
                    className="w-full appearance-none bg-[#fbf9f5] border border-[#e5d9c9] rounded-xl px-4 py-3.5 text-sm text-[#2b2725] focus:outline-none focus:ring-2 focus:ring-[#b85d19]/40 focus:border-[#b85d19] cursor-pointer transition-colors"
                  >
                    <option value="short">Short Haul (Under 100 km)</option>
                    <option value="medium">Medium Haul (100-300 km)</option>
                    <option value="long">Long Haul (300+ km)</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-[#8b8075]">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Weight Slider */}
              <div className="mb-10">
                <div className="flex items-center justify-between mb-3">
                  <label 
                    htmlFor="weight-range-slider"
                    className="text-[11px] font-bold uppercase tracking-wider text-[#8b8075]"
                  >
                    WEIGHT
                  </label>
                  <span className="text-sm font-semibold text-[#231f20]">
                    {weightKg} kg
                  </span>
                </div>

                <div className="relative flex items-center">
                  <input
                    id="weight-range-slider"
                    type="range"
                    min="1"
                    max="30"
                    step="1"
                    value={weightKg}
                    onChange={(e) => setWeightKg(parseInt(e.target.value, 10))}
                    className="w-full h-1.5 bg-[#e4d6c4] rounded-lg appearance-none cursor-pointer accent-[#b85d19]"
                  />
                </div>
                <div className="flex justify-between text-[10px] text-[#a89c8f] mt-1">
                  <span>1 kg</span>
                  <span>15 kg</span>
                  <span>30 kg</span>
                </div>
              </div>

              {/* Result & CTA Bottom Row */}
              <div className="flex items-end justify-between pt-6 border-t border-[#f4ece1]">
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#8b8075] mb-1">
                    ESTIMATED FARE
                  </span>
                  <div className="font-serif-editorial text-3xl sm:text-4xl text-[#b85d19] font-normal">
                    ₹{currentFare}
                  </div>
                </div>

                <button
                  id="estimate-book-now-btn"
                  type="button"
                  onClick={handleBookNow}
                  className="bg-[#b85d19] hover:bg-[#9e4a0e] text-white text-xs font-bold tracking-wider uppercase px-7 py-3.5 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer active:scale-95"
                >
                  BOOK NOW
                </button>
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
