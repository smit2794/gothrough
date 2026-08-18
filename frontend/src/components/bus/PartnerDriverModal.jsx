import { useState, useEffect } from 'react';
import { X, Store, Truck, CheckCircle2 } from 'lucide-react';

export function PartnerDriverModal({
  isOpen,
  onClose,
  initialType = 'operator',
}) {
  const [type, setType] = useState(initialType);
  const [name, setName] = useState('');
  const [companyOrVehicle, setCompanyOrVehicle] = useState('');
  const [contact, setContact] = useState('');
  const [cityRegion, setCityRegion] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setType(initialType);
  }, [initialType]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      onClose();
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#231f20]/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-[#faf7f2] rounded-3xl border border-[#ebdccb] shadow-2xl max-w-lg w-full overflow-hidden text-[#231f20]">
        
        {/* Header */}
        <div className="bg-white px-6 py-5 border-b border-[#ebdccb] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#f4eee3] flex items-center justify-center text-[#b85d19]">
              {type === 'operator' ? <Store className="w-5 h-5" /> : <Truck className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-serif-editorial text-xl font-medium text-[#231f20]">
                {type === 'operator' ? 'Bus Operator Network' : 'Fleet Driver Onboarding'}
              </h3>
              <p className="text-xs text-[#71655a]">
                {type === 'operator' ? 'Monetize scheduled route luggage holds' : 'Join approved operator fleets'}
              </p>
            </div>
          </div>

          <button
            id="close-partner-modal-btn"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#f4eee3] hover:bg-[#ebdccb] text-[#554c43] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8">
          {/* Toggle Type */}
          <div className="flex bg-[#f4eee3] p-1 rounded-xl mb-6 border border-[#ebdccb]">
            <button
              type="button"
              onClick={() => setType('operator')}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                type === 'operator'
                  ? 'bg-white text-[#231f20] shadow-2xs'
                  : 'text-[#71655a] hover:text-[#231f20]'
              }`}
            >
              Bus Operator
            </button>
            <button
              type="button"
              onClick={() => setType('driver')}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                type === 'driver'
                  ? 'bg-white text-[#231f20] shadow-2xs'
                  : 'text-[#71655a] hover:text-[#231f20]'
              }`}
            >
              Fleet Driver
            </button>
          </div>

          {submitted ? (
            <div className="text-center py-8 space-y-3">
              <div className="w-12 h-12 rounded-full bg-[#faebd7] text-[#b85d19] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="font-serif-editorial text-2xl text-[#231f20]">
                Inquiry Received!
              </h4>
              <p className="text-xs text-[#71655a] max-w-xs mx-auto">
                Our logistics onboarding team will review your details and reach out shortly.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label 
                  htmlFor="partner-name-input"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-1"
                >
                  Contact Name
                </label>
                <input
                  id="partner-name-input"
                  type="text"
                  required
                  placeholder="e.g. Rahul Mehta"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#e2d6c6] rounded-xl text-xs text-[#231f20] focus:outline-none focus:ring-1 focus:ring-[#b85d19]"
                />
              </div>

              <div>
                <label 
                  htmlFor="partner-company-vehicle-input"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-1"
                >
                  {type === 'operator' ? 'Bus Company / Fleet Name' : 'Driver License / Contact'}
                </label>
                <input
                  id="partner-company-vehicle-input"
                  type="text"
                  required
                  placeholder={type === 'operator' ? 'e.g. Gujarat Travels Line (12 buses)' : 'e.g. Commercial Driving License'}
                  value={companyOrVehicle}
                  onChange={(e) => setCompanyOrVehicle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#e2d6c6] rounded-xl text-xs text-[#231f20] focus:outline-none focus:ring-1 focus:ring-[#b85d19]"
                />
              </div>

              <div>
                <label 
                  htmlFor="partner-operating-region-input"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-1"
                >
                  Primary Operating Route / City
                </label>
                <input
                  id="partner-operating-region-input"
                  type="text"
                  required
                  placeholder="e.g. Ahmedabad to Surat Corridor"
                  value={cityRegion}
                  onChange={(e) => setCityRegion(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#e2d6c6] rounded-xl text-xs text-[#231f20] focus:outline-none focus:ring-1 focus:ring-[#b85d19]"
                />
              </div>

              <div>
                <label 
                  htmlFor="partner-phone-email-input"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-1"
                >
                  Phone & Email
                </label>
                <input
                  id="partner-phone-email-input"
                  type="text"
                  required
                  placeholder="contact@gothrough.com or +91 98765 43210"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#e2d6c6] rounded-xl text-xs text-[#231f20] focus:outline-none focus:ring-1 focus:ring-[#b85d19]"
                />
              </div>

              <button
                id="partner-submit-btn"
                type="submit"
                className="w-full mt-3 bg-[#b85d19] hover:bg-[#9e4a0e] text-white text-xs font-bold uppercase tracking-wider py-3.5 rounded-xl shadow-sm transition-all cursor-pointer"
              >
                Submit Partnership Inquiry
              </button>
            </form>
          )}

        </div>

      </div>
    </div>
  );
}
