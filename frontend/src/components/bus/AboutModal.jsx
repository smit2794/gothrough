import { X, Bus, Leaf, Clock, ShieldCheck } from 'lucide-react';

export function AboutModal({
  isOpen,
  onClose,
  topic = 'About GoThrough',
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#231f20]/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-[#faf7f2] rounded-3xl border border-[#ebdccb] shadow-2xl max-w-2xl w-full overflow-hidden text-[#231f20]">
        
        {/* Header */}
        <div className="bg-white px-6 py-5 border-b border-[#ebdccb] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#f4eee3] flex items-center justify-center text-[#b85d19] border border-[#e4d6c4]">
              <Bus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif-editorial text-xl font-medium text-[#231f20]">
                {topic}
              </h3>
              <p className="text-xs text-[#71655a]">
                Harnessing existing passenger bus corridors
              </p>
            </div>
          </div>

          <button
            id="close-about-modal-btn"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#f4eee3] hover:bg-[#ebdccb] text-[#554c43] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8 space-y-6 max-h-[75vh] overflow-y-auto text-xs sm:text-sm text-[#5a5047] leading-relaxed">
          <div className="space-y-4">
            <h4 className="font-serif-editorial text-2xl text-[#231f20] font-normal">
              Simplicity in Intercity Bus Logistics
            </h4>
            <p>
              Every day, thousands of intercity scheduled buses travel between commercial hubs carrying passengers with unused lower luggage hold capacity.
            </p>
            <p>
              <strong>GoThrough</strong> bridges this efficiency gap. By turning regular bus departures into scheduled freight corridors, we provide express parcel delivery that is <strong>up to 60% cheaper</strong> with <strong>zero additional carbon emissions</strong>.
            </p>
          </div>

          {/* Highlights Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="bg-white p-4 rounded-2xl border border-[#ebdccb]">
              <div className="w-8 h-8 rounded-lg bg-[#faebd7] text-[#b85d19] flex items-center justify-center mb-3">
                <Leaf className="w-4 h-4" />
              </div>
              <h5 className="font-bold text-xs text-[#231f20] mb-1">Zero Extra Vans</h5>
              <p className="text-[11px] text-[#71655a]">Utilizes buses already scheduled on highway routes.</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#ebdccb]">
              <div className="w-8 h-8 rounded-lg bg-[#faebd7] text-[#b85d19] flex items-center justify-center mb-3">
                <Clock className="w-4 h-4" />
              </div>
              <h5 className="font-bold text-xs text-[#231f20] mb-1">Same-Day Speed</h5>
              <p className="text-[11px] text-[#71655a]">Parcels depart on the next scheduled bus within 1–2 hours.</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#ebdccb]">
              <div className="w-8 h-8 rounded-lg bg-[#faebd7] text-[#b85d19] flex items-center justify-center mb-3">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h5 className="font-bold text-xs text-[#231f20] mb-1">OTP Safety</h5>
              <p className="text-[11px] text-[#71655a]">4-Digit security OTP verification at recipient handover.</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-[#ebdccb] space-y-3">
            <h5 className="font-bold text-xs uppercase tracking-wider text-[#231f20]">
              Network Coverage
            </h5>
            <p className="text-xs text-[#68584b]">
              Our network connects major commercial cities including Ahmedabad, Surat, Vadodara, Rajkot, Mumbai, Pune, Delhi, and more with daily bus parcel dispatches.
            </p>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              id="about-done-btn"
              type="button"
              onClick={onClose}
              className="bg-[#b85d19] hover:bg-[#9e4a0e] text-white text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
