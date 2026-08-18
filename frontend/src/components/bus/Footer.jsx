import { useState } from 'react';
import { Bus, Share2, Mail, Check } from 'lucide-react';

export function Footer({
  onOpenAbout,
  onOpenLegal,
  onOpenHowItWorks,
  onOpenPricing,
}) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [showMailToast, setShowMailToast] = useState(false);

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleMail = () => {
    setShowMailToast(true);
    setTimeout(() => setShowMailToast(false), 3000);
  };

  return (
    <footer className="bg-[#faf7f2] border-t border-[#ebdccb] pt-16 pb-12 text-[#2c2825] relative">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Main Footer Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-16">
          
          {/* Left Column: Brand & Mission */}
          <div className="md:col-span-5 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#b85d19] flex items-center justify-center text-white shadow-2xs">
                <Bus className="w-4 h-4" strokeWidth={2.2} />
              </div>
              <span className="font-serif-editorial text-2xl font-bold text-[#231f20] tracking-tight">
                GoThrough
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#71655a] max-w-sm leading-relaxed">
              India's premier bus-based intercity parcel delivery network. Fast, affordable, and eco-friendly.
            </p>

            {/* Social & Action Circular Buttons */}
            <div className="flex items-center gap-3 pt-2">
              <button
                id="footer-share-btn"
                type="button"
                onClick={handleShare}
                aria-label="Share Link"
                title="Share link"
                className="w-9 h-9 rounded-full bg-[#f4eee3] hover:bg-[#b85d19] text-[#6b6055] hover:text-white flex items-center justify-center border border-[#e4d6c4] transition-all cursor-pointer relative group"
              >
                {copiedLink ? <Check className="w-4 h-4 text-emerald-600 group-hover:text-white" /> : <Share2 className="w-4 h-4" />}
                {copiedLink && (
                  <span className="absolute -top-7 left-1/2 -translate-x-1/2 bg-[#231f20] text-white text-[10px] py-0.5 px-2 rounded whitespace-nowrap">
                    Link copied!
                  </span>
                )}
              </button>

              <button
                id="footer-mail-btn"
                type="button"
                onClick={handleMail}
                aria-label="Contact via Email"
                title="Contact support"
                className="w-9 h-9 rounded-full bg-[#f4eee3] hover:bg-[#b85d19] text-[#6b6055] hover:text-white flex items-center justify-center border border-[#e4d6c4] transition-all cursor-pointer relative group"
              >
                <Mail className="w-4 h-4" />
                {showMailToast && (
                  <span className="absolute -top-7 left-1/2 -translate-x-1/2 bg-[#231f20] text-white text-[10px] py-0.5 px-2 rounded whitespace-nowrap">
                    support@gothrough.com
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Right Navigation Columns */}
          <div className="md:col-span-7 grid grid-cols-3 gap-6 sm:gap-8">
            
            {/* COMPANY */}
            <div>
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-4">
                COMPANY
              </h4>
              <ul className="space-y-2.5 text-xs text-[#594f47]">
                <li>
                  <button 
                    onClick={onOpenAbout} 
                    className="hover:text-[#b85d19] transition-colors text-left cursor-pointer"
                  >
                    About Us
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => onOpenLegal('Careers')} 
                    className="hover:text-[#b85d19] transition-colors text-left cursor-pointer"
                  >
                    Careers
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => onOpenLegal('Press')} 
                    className="hover:text-[#b85d19] transition-colors text-left cursor-pointer"
                  >
                    Press
                  </button>
                </li>
              </ul>
            </div>

            {/* RESOURCES */}
            <div>
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-4">
                RESOURCES
              </h4>
              <ul className="space-y-2.5 text-xs text-[#594f47]">
                <li>
                  <button 
                    onClick={onOpenHowItWorks} 
                    className="hover:text-[#b85d19] transition-colors text-left cursor-pointer"
                  >
                    How it Works
                  </button>
                </li>
                <li>
                  <button 
                    onClick={onOpenPricing} 
                    className="hover:text-[#b85d19] transition-colors text-left cursor-pointer"
                  >
                    Pricing
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => onOpenLegal('Help Center')} 
                    className="hover:text-[#b85d19] transition-colors text-left cursor-pointer"
                  >
                    Help Center
                  </button>
                </li>
              </ul>
            </div>

            {/* LEGAL */}
            <div>
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#8b8075] mb-4">
                LEGAL
              </h4>
              <ul className="space-y-2.5 text-xs text-[#594f47]">
                <li>
                  <button 
                    onClick={() => onOpenLegal('Privacy Policy')} 
                    className="hover:text-[#b85d19] transition-colors text-left cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => onOpenLegal('Terms of Service')} 
                    className="hover:text-[#b85d19] transition-colors text-left cursor-pointer"
                  >
                    Terms of Service
                  </button>
                </li>
                <li>
                  <button 
                    onClick={() => onOpenLegal('Cookie Policy')} 
                    className="hover:text-[#b85d19] transition-colors text-left cursor-pointer"
                  >
                    Cookie Policy
                  </button>
                </li>
              </ul>
            </div>

          </div>

        </div>

        {/* Bottom Copyright */}
        <div className="pt-8 border-t border-[#ebdccb]/60 text-center text-xs text-[#8c8176]">
          © 2026 GoThrough Bus Parcel Delivery Network. All rights reserved.
        </div>

      </div>
    </footer>
  );
}
