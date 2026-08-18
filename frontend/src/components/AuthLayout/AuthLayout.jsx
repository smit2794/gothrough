import { Link } from 'react-router-dom';
import { Bus, ArrowLeft, ShieldCheck, Truck, Clock } from 'lucide-react';

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="min-h-screen bg-[#faf7f2] flex flex-col justify-between selection:bg-[#c05621]/20 selection:text-[#9c4215] text-[#231f20]">
      
      {/* Top Header Navigation */}
      <header className="px-6 sm:px-10 py-6 flex items-center justify-between border-b border-[#ebdccb]/50 bg-[#faf7f2]/80 backdrop-blur-xs">
        <Link to="/" className="flex items-center gap-2.5 group">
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
        </Link>

        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#71655a] hover:text-[#b85d19] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Website
        </Link>
      </header>

      {/* Main Content Area */}
      <main className="flex-grow flex items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Left Column: Platform Trust & Highlights (Hidden on small screens) */}
          <div className="hidden lg:block lg:col-span-5 space-y-8 pr-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#b85d19] bg-[#faebd7] px-3 py-1 rounded-full border border-[#f3d3b3]">
                Intercity Logistics
              </span>
              <h2 className="font-serif-editorial text-3xl xl:text-4xl text-[#231f20] font-normal leading-tight mt-4 mb-3">
                Ship Smarter Across Regional Bus Corridors
              </h2>
              <p className="text-xs sm:text-sm text-[#71655a] leading-relaxed">
                Connect directly with verified bus operators, manage real-time parcel space, and track deliveries with OTP security.
              </p>
            </div>

            {/* Micro Highlights */}
            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-3 bg-white/70 p-3.5 rounded-2xl border border-[#ebdccb]">
                <div className="w-8 h-8 rounded-lg bg-[#faebd7] text-[#b85d19] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Truck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#231f20]">Scheduled Bus Holds</h4>
                  <p className="text-[11px] text-[#71655a]">Utilizes unused luggage space on regular highway bus routes.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-white/70 p-3.5 rounded-2xl border border-[#ebdccb]">
                <div className="w-8 h-8 rounded-lg bg-[#faebd7] text-[#b85d19] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#231f20]">Same-Day Dispatch</h4>
                  <p className="text-[11px] text-[#71655a]">Parcels move on the very next scheduled departure.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-white/70 p-3.5 rounded-2xl border border-[#ebdccb]">
                <div className="w-8 h-8 rounded-lg bg-[#faebd7] text-[#b85d19] flex items-center justify-center flex-shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#231f20]">4-Digit OTP Verification</h4>
                  <p className="text-[11px] text-[#71655a]">Guaranteed security at recipient pickup terminals.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column / Center: Card Container */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-3xl border border-[#ebdccb] shadow-[0_16px_45px_-12px_rgba(139,94,60,0.12)] p-6 sm:p-10">
              
              {/* Header Title */}
              <div className="text-center mb-8">
                <h1 className="font-serif-editorial text-2xl sm:text-3xl text-[#231f20] font-medium tracking-tight mb-2">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs sm:text-sm text-[#71655a] max-w-sm mx-auto">
                    {subtitle}
                  </p>
                )}
              </div>

              {children}
            </div>
          </div>

        </div>
      </main>

      {/* Footer copyright */}
      <footer className="px-6 py-4 text-center border-t border-[#ebdccb]/40 text-[11px] text-[#8b8075]">
        © {new Date().getFullYear()} GoThrough Parcel Network. All rights reserved.
      </footer>

    </div>
  );
}
