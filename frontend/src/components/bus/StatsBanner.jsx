export function StatsBanner() {
  return (
    <section className="py-20 bg-[#faf7f2] relative border-t border-[#ebdccb]/30">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8 text-center divide-y md:divide-y-0 md:divide-x divide-[#ebdccb]/60">
          
          {/* Stat 1 */}
          <div className="pt-6 md:pt-0 md:px-6 flex flex-col items-center">
            <div className="font-serif-editorial text-5xl sm:text-6xl text-[#b85d19] font-normal tracking-tight mb-2">
              72<span className="text-4xl sm:text-5xl font-light text-[#b85d19] ml-1">+</span>
            </div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#71655a]">
              ACTIVE INTERCITY BUSES
            </span>
          </div>

          {/* Stat 2 */}
          <div className="pt-6 md:pt-0 md:px-6 flex flex-col items-center">
            <div className="font-serif-editorial text-5xl sm:text-6xl text-[#b85d19] font-normal tracking-tight mb-2">
              17
            </div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#71655a]">
              MAJOR CITIES CONNECTED
            </span>
          </div>

          {/* Stat 3 */}
          <div className="pt-6 md:pt-0 md:px-6 flex flex-col items-center">
            <div className="font-serif-editorial text-5xl sm:text-6xl text-[#b85d19] font-normal tracking-tight mb-2">
              10<span className="text-3xl sm:text-4xl font-normal text-[#b85d19] ml-0.5">k+</span>
            </div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#71655a]">
              PARCELS DELIVERED SAFELY
            </span>
          </div>

        </div>
      </div>
    </section>
  );
}
