import { useState, useEffect } from 'react';
import { X, Search, MapPin, Bus, ShieldCheck, AlertCircle } from 'lucide-react';
import { MOCK_TRACKINGS } from '../../data/mockData';

export function TrackingModal({
  isOpen,
  onClose,
  initialTrackingId = 'BP-84291',
}) {
  const [searchId, setSearchId] = useState(initialTrackingId);
  const [currentTracking, setCurrentTracking] = useState(
    MOCK_TRACKINGS[initialTrackingId] || MOCK_TRACKINGS['BP-84291']
  );
  const [notFoundMessage, setNotFoundMessage] = useState(false);

  useEffect(() => {
    if (initialTrackingId) {
      setSearchId(initialTrackingId);
      if (MOCK_TRACKINGS[initialTrackingId]) {
        setCurrentTracking(MOCK_TRACKINGS[initialTrackingId]);
        setNotFoundMessage(false);
      }
    }
  }, [initialTrackingId]);

  if (!isOpen) return null;

  const handleSearch = (e) => {
    e.preventDefault();
    const cleanId = searchId.trim().toUpperCase();
    if (MOCK_TRACKINGS[cleanId]) {
      setCurrentTracking(MOCK_TRACKINGS[cleanId]);
      setNotFoundMessage(false);
    } else {
      setNotFoundMessage(true);
    }
  };

  const selectPrebuilt = (id) => {
    setSearchId(id);
    setCurrentTracking(MOCK_TRACKINGS[id]);
    setNotFoundMessage(false);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#231f20]/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-[#faf7f2] rounded-3xl border border-[#ebdccb] shadow-2xl max-w-3xl w-full overflow-hidden text-[#231f20]">
        
        {/* Header */}
        <div className="bg-white px-6 py-5 border-b border-[#ebdccb] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#f4eee3] flex items-center justify-center text-[#b85d19] border border-[#e4d6c4]">
              <Bus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif-editorial text-xl font-medium text-[#231f20]">
                Live Parcel Tracker
              </h3>
              <p className="text-xs text-[#71655a]">
                Real-time intercity bus network telemetry
              </p>
            </div>
          </div>

          <button
            id="close-tracking-modal-btn"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#f4eee3] hover:bg-[#ebdccb] text-[#554c43] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 sm:p-8 space-y-6 max-h-[80vh] overflow-y-auto">
          
          {/* Tracking Search Bar */}
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <input
                id="modal-track-search-input"
                type="text"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                placeholder="Enter Parcel ID (e.g. BP-84291, BP-11504)"
                className="w-full pl-4 pr-10 py-3 bg-white border border-[#e2d6c6] rounded-xl text-sm font-mono text-[#231f20] placeholder-[#a89c8f] focus:outline-none focus:ring-2 focus:ring-[#b85d19]/40 focus:border-[#b85d19]"
              />
              <Search className="w-4 h-4 text-[#a89c8f] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            <button
              id="modal-track-submit-btn"
              type="submit"
              className="bg-[#b85d19] hover:bg-[#9e4a0e] text-white text-xs font-bold uppercase tracking-wider px-6 py-3 rounded-xl transition-colors cursor-pointer"
            >
              TRACK
            </button>
          </form>

          {/* Quick Select demo IDs */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#71655a]">
            <span>Active Sample Parcels:</span>
            {Object.keys(MOCK_TRACKINGS).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => selectPrebuilt(id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                  currentTracking?.id === id
                    ? 'bg-[#b85d19] text-white font-bold'
                    : 'bg-white border border-[#e2d6c6] hover:bg-[#f4eee3]'
                }`}
              >
                {id}
              </button>
            ))}
          </div>

          {notFoundMessage && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-700 flex-shrink-0" />
              <span>Parcel ID not found in current active dispatches. Try clicking <strong>BP-84291</strong> or <strong>BP-11504</strong> above.</span>
            </div>
          )}

          {currentTracking && (
            <div className="space-y-6">
              
              {/* Status Header Card */}
              <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#e8dcd0] shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-4 border-b border-[#f4ece1]">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-[#b85d19] bg-[#faebd7] px-2.5 py-0.5 rounded-md">
                      #{currentTracking.id}
                    </span>
                    <h4 className="font-serif-editorial text-2xl text-[#231f20] font-medium mt-1">
                      {currentTracking.statusText}
                    </h4>
                  </div>
                  <div className="text-right sm:text-right">
                    <span className="text-[10px] uppercase font-bold text-[#8b8075] block">Estimated Arrival</span>
                    <span className="text-sm font-semibold text-[#231f20]">{currentTracking.eta}</span>
                  </div>
                </div>

                {/* Progress Bar with Bus Icon */}
                <div className="relative pt-6 pb-2">
                  <div className="w-full h-2 bg-[#ebdccb] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#b85d19] transition-all duration-500 rounded-full"
                      style={{ width: `${currentTracking.progressPercent}%` }}
                    />
                  </div>
                  {/* Moving Bus indicator */}
                  <div
                    className="absolute top-1 transform -translate-x-1/2 transition-all duration-500"
                    style={{ left: `${Math.max(5, Math.min(95, currentTracking.progressPercent))}%` }}
                  >
                    <div className="w-7 h-7 rounded-full bg-[#b85d19] text-white flex items-center justify-center shadow-md">
                      <Bus className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>

                {/* Origin to Destination Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-4 border-t border-[#f4ece1] text-xs">
                  <div>
                    <span className="text-[#8b8075] block">Origin</span>
                    <span className="font-semibold text-[#231f20]">{currentTracking.origin}</span>
                  </div>
                  <div>
                    <span className="text-[#8b8075] block">Destination</span>
                    <span className="font-semibold text-[#231f20]">{currentTracking.destination}</span>
                  </div>
                  <div>
                    <span className="text-[#8b8075] block">Carrier Bus</span>
                    <span className="font-semibold text-[#231f20]">#{currentTracking.busNumber}</span>
                  </div>
                  <div>
                    <span className="text-[#8b8075] block">Package Weight</span>
                    <span className="font-semibold text-[#231f20]">{currentTracking.weightKg} kg</span>
                  </div>
                </div>
              </div>

              {/* Timeline Steps */}
              <div className="bg-white rounded-2xl p-6 border border-[#e8dcd0]">
                <h5 className="font-serif-editorial text-lg text-[#231f20] font-medium mb-6">
                  Transit Milestones & Live Log
                </h5>

                <div className="space-y-6 relative pl-6 border-l-2 border-[#ebdccb] ml-3">
                  {currentTracking.timeline.map((step, idx) => (
                    <div key={idx} className="relative">
                      {/* Node circle */}
                      <div
                        className={`absolute -left-[31px] top-0.5 w-4 h-4 rounded-full border-2 ${
                          step.completed
                            ? 'bg-[#b85d19] border-white ring-2 ring-[#b85d19]'
                            : 'bg-white border-[#c9baaa]'
                        }`}
                      />

                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-1">
                        <div>
                          <p className={`text-sm font-semibold ${step.completed ? 'text-[#231f20]' : 'text-[#8b8075]'}`}>
                            {step.title}
                          </p>
                          <p className="text-xs text-[#6b625b] mt-0.5">{step.description}</p>
                          <div className="flex items-center gap-1 text-[11px] text-[#9c8e80] mt-1">
                            <MapPin className="w-3 h-3 text-[#b85d19]" />
                            <span>{step.location}</span>
                          </div>
                        </div>
                        <span className="text-xs font-mono text-[#8b8075] bg-[#faf7f2] px-2 py-0.5 rounded border border-[#ebdccb] self-start mt-1 sm:mt-0">
                          {step.time}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Security Details */}
              <div className="p-4 rounded-xl bg-[#faebd7]/50 border border-[#ebdccb] flex items-center justify-between text-xs text-[#68584b]">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#b85d19]" />
                  <span>Secure 4-Digit OTP verification code sent to recipient upon bus arrival.</span>
                </div>
                <span className="font-semibold text-[#b85d19]">OTP Secured</span>
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
}
