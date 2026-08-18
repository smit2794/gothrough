import { useState } from 'react';
import { X, Bus, Check, ArrowRight, User } from 'lucide-react';

export function BookingModal({
  isOpen,
  onClose,
  selectedRoute,
  initialWeight = 10,
  initialPrice,
  onBookingSuccess,
}) {
  const [step, setStep] = useState('details');
  const [weight, setWeight] = useState(initialWeight);
  const [packageType, setPackageType] = useState('Standard Box');
  const [isFragile, setIsFragile] = useState(false);
  const [includeInsurance, setIncludeInsurance] = useState(true);

  // Sender & Receiver
  const [senderName, setSenderName] = useState('Rahul Mehta');
  const [senderPhone, setSenderPhone] = useState('+91 98765 43210');
  const [senderEmail, setSenderEmail] = useState('rahul@example.com');
  const [receiverName, setReceiverName] = useState('Priya Mehta');
  const [receiverPhone, setReceiverPhone] = useState('+91 91234 56789');
  const [pickupTerminal, setPickupTerminal] = useState('Central Station Luggage Hold #2');

  const [generatedTrackingId, setGeneratedTrackingId] = useState('');

  if (!isOpen) return null;

  const currentRoute = selectedRoute || {
    id: 'default-route',
    busNumber: 'GJ-01-AB-1234',
    origin: 'Ahmedabad, GJ',
    originCode: 'AHM',
    destination: 'Surat, GJ',
    destinationCode: 'ST',
    departureTime: '11:30 AM',
    departureRelative: 'Departs in 45m',
    arrivalTime: '03:45 PM',
    duration: '4h 15m',
    availableKg: 35,
    maxWeightKg: 100,
    basePrice: 120,
    frequency: 'Every 2 hours',
    operator: 'Gujarat Travels Express',
    busType: 'Volvo 9600 AC Sleeper',
    features: ['Climate Controlled Cargo', 'GPS Live Tracking'],
  };

  const calculatedTotal = (
    (initialPrice || currentRoute.basePrice + weight * 8) +
    (isFragile ? 30 : 0) +
    (includeInsurance ? 20 : 0)
  ).toFixed(0);

  const handleCompleteBooking = (e) => {
    e.preventDefault();
    const newId = `BP-${Math.floor(10000 + Math.random() * 90000)}`;
    setGeneratedTrackingId(newId);
    setStep('confirmation');
  };

  const handleFinish = () => {
    onBookingSuccess(generatedTrackingId);
    onClose();
    setStep('details');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#231f20]/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-[#faf7f2] rounded-3xl border border-[#ebdccb] shadow-2xl max-w-2xl w-full overflow-hidden text-[#231f20]">
        
        {/* Modal Header */}
        <div className="bg-white px-6 py-5 border-b border-[#ebdccb] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#b85d19] flex items-center justify-center text-white shadow-2xs">
              <Bus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif-editorial text-xl font-medium text-[#231f20]">
                {step === 'confirmation' ? 'Booking Confirmed!' : 'Reserve Bus Cargo Space'}
              </h3>
              <p className="text-xs text-[#71655a]">
                #{currentRoute.busNumber} • {currentRoute.origin} → {currentRoute.destination}
              </p>
            </div>
          </div>

          <button
            id="close-booking-modal-btn"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#f4eee3] hover:bg-[#ebdccb] text-[#554c43] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 sm:p-8">
          {step === 'details' && (
            <div className="space-y-6">
              
              {/* Route Banner */}
              <div className="bg-white rounded-2xl p-5 border border-[#ebdccb] flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#b85d19] bg-[#faebd7] px-2.5 py-0.5 rounded">
                    {currentRoute.departureRelative}
                  </span>
                  <div className="flex items-center gap-2 mt-2 font-semibold text-sm sm:text-base">
                    <span>{currentRoute.origin}</span>
                    <ArrowRight className="w-4 h-4 text-[#8b8075]" />
                    <span>{currentRoute.destination}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-[#71655a] block">Departure</span>
                  <span className="font-bold text-sm text-[#231f20]">{currentRoute.departureTime}</span>
                </div>
              </div>

              {/* Weight Adjustment */}
              <div className="bg-white rounded-2xl p-5 border border-[#ebdccb] space-y-4">
                <div className="flex justify-between items-center">
                  <label 
                    htmlFor="booking-weight-slider"
                    className="text-xs font-bold uppercase tracking-wider text-[#8b8075]"
                  >
                    Parcel Weight
                  </label>
                  <span className="text-base font-bold text-[#b85d19]">{weight} kg</span>
                </div>
                <input
                  id="booking-weight-slider"
                  type="range"
                  min="1"
                  max={currentRoute.availableKg || 30}
                  value={weight}
                  onChange={(e) => setWeight(parseInt(e.target.value, 10))}
                  className="w-full h-2 bg-[#e4d6c4] rounded-lg appearance-none cursor-pointer accent-[#b85d19]"
                />
                <div className="flex justify-between text-[11px] text-[#8b8075]">
                  <span>1 kg (Envelope / Small box)</span>
                  <span>{currentRoute.availableKg} kg available max</span>
                </div>
              </div>

              {/* Parcel Type & Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl p-4 border border-[#ebdccb]">
                  <label 
                    htmlFor="package-type-select"
                    className="block text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-2"
                  >
                    Packaging Type
                  </label>
                  <select
                    id="package-type-select"
                    value={packageType}
                    onChange={(e) => setPackageType(e.target.value)}
                    className="w-full bg-[#faf8f5] border border-[#e2d6c6] rounded-xl px-3 py-2 text-xs text-[#231f20] focus:outline-none"
                  >
                    <option value="Standard Box">Standard Carton Box</option>
                    <option value="Secure Document Bag">Secure Document Envelope</option>
                    <option value="Luggage / Bag">Luggage / Duffle Bag</option>
                    <option value="Custom Crated Cargo">Custom Crated Cargo</option>
                  </select>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-[#ebdccb] space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-[#3b3530]">
                    <input
                      type="checkbox"
                      checked={isFragile}
                      onChange={(e) => setIsFragile(e.target.checked)}
                      className="rounded text-[#b85d19] focus:ring-[#b85d19]"
                    />
                    <span>Fragile Handling (+ ₹30)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-[#3b3530]">
                    <input
                      type="checkbox"
                      checked={includeInsurance}
                      onChange={(e) => setIncludeInsurance(e.target.checked)}
                      className="rounded text-[#b85d19] focus:ring-[#b85d19]"
                    />
                    <span>Comprehensive Insurance (+ ₹20)</span>
                  </label>
                </div>
              </div>

              {/* Bottom Total & Next */}
              <div className="flex items-center justify-between pt-4 border-t border-[#ebdccb]">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#8b8075] block">Total Estimate</span>
                  <span className="font-serif-editorial text-3xl text-[#b85d19] font-medium">₹{calculatedTotal}</span>
                </div>

                <button
                  id="booking-next-sender-btn"
                  type="button"
                  onClick={() => setStep('sender_receiver')}
                  className="bg-[#b85d19] hover:bg-[#9e4a0e] text-white text-xs font-bold tracking-wider uppercase px-7 py-3.5 rounded-xl shadow-sm hover:shadow transition-all flex items-center gap-2 cursor-pointer"
                >
                  Continue to Sender Info
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

            </div>
          )}

          {step === 'sender_receiver' && (
            <form onSubmit={handleCompleteBooking} className="space-y-6">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                
                {/* Sender Info */}
                <div className="bg-white rounded-2xl p-5 border border-[#ebdccb] space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#b85d19] flex items-center gap-1.5">
                    <User className="w-4 h-4" />
                    Sender (Drop-off)
                  </h4>

                  <div>
                    <label 
                      htmlFor="sender-full-name-input"
                      className="block text-[11px] text-[#71655a] mb-1"
                    >
                      Full Name
                    </label>
                    <input
                      id="sender-full-name-input"
                      type="text"
                      required
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      className="w-full bg-[#faf8f5] border border-[#e2d6c6] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label 
                      htmlFor="sender-phone-number-input"
                      className="block text-[11px] text-[#71655a] mb-1"
                    >
                      Mobile Phone (for Drop-off SMS)
                    </label>
                    <input
                      id="sender-phone-number-input"
                      type="tel"
                      required
                      value={senderPhone}
                      onChange={(e) => setSenderPhone(e.target.value)}
                      className="w-full bg-[#faf8f5] border border-[#e2d6c6] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label 
                      htmlFor="sender-email-address-input"
                      className="block text-[11px] text-[#71655a] mb-1"
                    >
                      Email Receipt
                    </label>
                    <input
                      id="sender-email-address-input"
                      type="email"
                      required
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      className="w-full bg-[#faf8f5] border border-[#e2d6c6] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                {/* Receiver Info */}
                <div className="bg-white rounded-2xl p-5 border border-[#ebdccb] space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#b85d19] flex items-center gap-1.5">
                    <User className="w-4 h-4" />
                    Recipient (Collection)
                  </h4>

                  <div>
                    <label 
                      htmlFor="receiver-full-name-input"
                      className="block text-[11px] text-[#71655a] mb-1"
                    >
                      Full Name
                    </label>
                    <input
                      id="receiver-full-name-input"
                      type="text"
                      required
                      value={receiverName}
                      onChange={(e) => setReceiverName(e.target.value)}
                      className="w-full bg-[#faf8f5] border border-[#e2d6c6] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label 
                      htmlFor="receiver-phone-number-input"
                      className="block text-[11px] text-[#71655a] mb-1"
                    >
                      Recipient Phone (for Pickup OTP)
                    </label>
                    <input
                      id="receiver-phone-number-input"
                      type="tel"
                      required
                      value={receiverPhone}
                      onChange={(e) => setReceiverPhone(e.target.value)}
                      className="w-full bg-[#faf8f5] border border-[#e2d6c6] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label 
                      htmlFor="pickup-terminal-location-input"
                      className="block text-[11px] text-[#71655a] mb-1"
                    >
                      Arrival Locker / Terminal Desk
                    </label>
                    <input
                      id="pickup-terminal-location-input"
                      type="text"
                      value={pickupTerminal}
                      onChange={(e) => setPickupTerminal(e.target.value)}
                      className="w-full bg-[#faf8f5] border border-[#e2d6c6] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>

              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-4 border-t border-[#ebdccb]">
                <button
                  type="button"
                  onClick={() => setStep('details')}
                  className="text-xs font-semibold text-[#71655a] hover:text-[#231f20] cursor-pointer"
                >
                  ← Back to Details
                </button>

                <button
                  id="confirm-and-pay-btn"
                  type="submit"
                  className="bg-[#b85d19] hover:bg-[#9e4a0e] text-white text-xs font-bold tracking-wider uppercase px-8 py-3.5 rounded-xl shadow-sm hover:shadow transition-all cursor-pointer"
                >
                  Confirm & Reserve (₹{calculatedTotal})
                </button>
              </div>

            </form>
          )}

          {step === 'confirmation' && (
            <div className="text-center space-y-6 py-4">
              <div className="w-16 h-16 rounded-full bg-[#faebd7] text-[#b85d19] flex items-center justify-center mx-auto border border-[#ebdccb]">
                <Check className="w-8 h-8 stroke-[2.5]" />
              </div>

              <div>
                <h4 className="font-serif-editorial text-3xl text-[#231f20] font-normal mb-2">
                  Cargo Space Reserved!
                </h4>
                <p className="text-xs text-[#68584b] max-w-md mx-auto">
                  Your bus luggage slot on #{currentRoute.busNumber} has been reserved. Drop off your parcel at the terminal 20 minutes before departure.
                </p>
              </div>

              {/* Digital Boarding Pass / Waybill Card */}
              <div className="bg-white rounded-2xl p-6 border border-[#ebdccb] max-w-md mx-auto text-left shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#f4ece1]">
                  <div>
                    <span className="text-[10px] text-[#8b8075] uppercase block font-bold">Assigned Tracking ID</span>
                    <span className="font-mono font-bold text-lg text-[#b85d19]">{generatedTrackingId}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-[#8b8075] uppercase block font-bold">Departure</span>
                    <span className="text-xs font-bold text-[#231f20]">{currentRoute.departureTime} Today</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[#8b8075] block text-[10px]">ROUTE</span>
                    <span className="font-semibold text-[#231f20]">{currentRoute.origin} → {currentRoute.destination}</span>
                  </div>
                  <div>
                    <span className="text-[#8b8075] block text-[10px]">WEIGHT / FARE</span>
                    <span className="font-semibold text-[#231f20]">{weight} kg • ₹{calculatedTotal}</span>
                  </div>
                  <div>
                    <span className="text-[#8b8075] block text-[10px]">SENDER</span>
                    <span className="font-semibold text-[#231f20]">{senderName}</span>
                  </div>
                  <div>
                    <span className="text-[#8b8075] block text-[10px]">RECIPIENT</span>
                    <span className="font-semibold text-[#231f20]">{receiverName}</span>
                  </div>
                </div>

                {/* Simulated Barcode */}
                <div className="pt-3 border-t border-[#f4ece1] flex flex-col items-center justify-center">
                  <div className="h-9 w-full bg-gradient-to-r from-black via-zinc-800 to-black opacity-80 flex items-center justify-around px-2 rounded">
                    {[...Array(24)].map((_, i) => (
                      <div
                        key={i}
                        className={`h-full bg-white ${i % 3 === 0 ? 'w-1' : i % 2 === 0 ? 'w-0.5' : 'w-1.5'}`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] font-mono text-[#8b8075] mt-1.5">{generatedTrackingId}-SEC-44</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <button
                  id="view-in-live-tracker-btn"
                  type="button"
                  onClick={handleFinish}
                  className="w-full sm:w-auto bg-[#b85d19] hover:bg-[#9e4a0e] text-white text-xs font-bold tracking-wider uppercase px-8 py-3.5 rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  Track In Live Map
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto bg-white border border-[#ebdccb] text-[#554c43] text-xs font-bold tracking-wider uppercase px-6 py-3.5 rounded-xl hover:bg-[#faf7f2] transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>

            </div>
          )}
        </div>

      </div>
    </div>
  );
}
