import { Store, Truck } from 'lucide-react';

export function PartnersSection({ onPartnerClick }) {
  return (
    <section className="py-20 bg-[#faf7f2] relative border-t border-[#ebdccb]/30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Container */}
        <div className="relative rounded-3xl overflow-hidden border border-[#ebdccb] shadow-[0_16px_50px_-15px_rgba(139,94,60,0.12)]">
          
          {/* Background */}
          <div className="absolute inset-0 bg-[#f4ece1] -z-10">
            <div className="absolute inset-0 bg-gradient-to-r from-[#faf6f0]/95 via-[#f5ede3]/85 to-[#faf6f0]/95 backdrop-blur-md" />
          </div>

          {/* Grid of Two Split Offerings */}
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#ebdccb]">
            
            {/* Left Block: Bus Operators */}
            <div className="p-8 sm:p-12 lg:p-14 flex flex-col justify-between space-y-8">
              <div>
                <div className="w-12 h-12 rounded-xl bg-[#f4eee3] border border-[#e4d6c4] flex items-center justify-center text-[#b85d19] mb-6">
                  <Store className="w-6 h-6" strokeWidth={1.8} />
                </div>

                <h3 className="font-serif-editorial text-3xl sm:text-4xl text-[#231f20] font-normal mb-4">
                  Bus Operators
                </h3>

                <p className="text-[#635950] text-sm sm:text-base leading-relaxed">
                  Monetize empty luggage trunk space on your scheduled journeys. Join GoThrough to generate extra revenue without running extra trips.
                </p>
              </div>

              <div>
                <button
                  id="partner-operators-btn"
                  type="button"
                  onClick={() => onPartnerClick('operator')}
                  className="w-full sm:w-auto bg-[#b85d19] hover:bg-[#9e4a0e] text-white text-xs font-bold tracking-wider uppercase px-8 py-3.5 rounded-xl shadow-sm hover:shadow transition-all duration-200 cursor-pointer text-center active:scale-95"
                >
                  PARTNER WITH US
                </button>
              </div>
            </div>

            {/* Right Block: Fleet Drivers */}
            <div className="p-8 sm:p-12 lg:p-14 flex flex-col justify-between space-y-8">
              <div>
                <div className="w-12 h-12 rounded-xl bg-[#f4eee3] border border-[#e4d6c4] flex items-center justify-center text-[#b85d19] mb-6">
                  <Truck className="w-6 h-6" strokeWidth={1.8} />
                </div>

                <h3 className="font-serif-editorial text-3xl sm:text-4xl text-[#231f20] font-normal mb-4">
                  Fleet Drivers
                </h3>

                <p className="text-[#635950] text-sm sm:text-base leading-relaxed">
                  Connect your driver profile with approved bus operators, view daily bus parcel journeys, and handle secure 4-digit OTP handovers.
                </p>
              </div>

              <div>
                <button
                  id="partner-driver-btn"
                  type="button"
                  onClick={() => onPartnerClick('driver')}
                  className="w-full sm:w-auto bg-white hover:bg-[#fbf9f6] text-[#231f20] hover:text-[#b85d19] border border-[#d6c7b2] text-xs font-bold tracking-wider uppercase px-8 py-3.5 rounded-xl shadow-2xs hover:shadow transition-all duration-200 cursor-pointer text-center active:scale-95"
                >
                  BECOME A DRIVER
                </button>
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}
