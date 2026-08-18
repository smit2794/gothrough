import { Smartphone, PackageCheck, Route, Inbox } from 'lucide-react';

export function ProcessSection({ onStepClick }) {
  const steps = [
    {
      number: '1',
      title: '1. Book',
      description: 'Select route, pickup and drop bus stops, journey date, and parcel weight.',
      icon: Smartphone,
    },
    {
      number: '2',
      title: '2. Drop-off',
      description: 'Hand over parcel to assigned bus driver at departure stop.',
      icon: Inbox,
    },
    {
      number: '3',
      title: '3. Track',
      description: 'Monitor real-time stop arrival updates and driver status.',
      icon: Route,
    },
    {
      number: '4',
      title: '4. Receive',
      description: 'Receiver verifies 4-digit OTP with driver for safe pickup.',
      icon: PackageCheck,
    },
  ];

  return (
    <section id="process" className="py-20 bg-[#faf7f2] relative border-t border-[#ebdccb]/40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="font-serif-editorial text-3xl sm:text-4xl text-[#231f20] font-normal tracking-tight mb-3">
            How GoThrough Works in 4 Steps
          </h2>
          <p className="text-[#6b625b] text-sm sm:text-base font-normal">
            A seamless intercity parcel flow utilizing scheduled bus routes.
          </p>
        </div>

        {/* 4-Step Connected Timeline */}
        <div className="relative">
          
          {/* Subtle Horizontal Line (Desktop) */}
          <div className="hidden md:block absolute top-[28px] left-[10%] right-[10%] h-[1px] bg-[#e3d3c1] z-0" />

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 md:gap-6 relative z-10">
            {steps.map((step, idx) => {
              const IconComp = step.icon;
              return (
                <div
                  key={step.number}
                  onClick={() => onStepClick && onStepClick(idx + 1)}
                  className="flex flex-col items-center text-center group cursor-pointer"
                >
                  {/* Icon Badge Container */}
                  <div className="w-14 h-14 rounded-2xl bg-white border border-[#e4d6c4] shadow-xs flex items-center justify-center text-[#b85d19] group-hover:border-[#b85d19] group-hover:scale-110 group-hover:shadow-md transition-all duration-300 mb-6 relative">
                    <IconComp className="w-6 h-6" strokeWidth={1.8} />
                    
                    {/* Tiny Step Indicator */}
                    <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#f4eee3] text-[#8c4c1e] text-[10px] font-bold flex items-center justify-center border border-[#ebdccb]">
                      {step.number}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="font-serif-editorial text-lg text-[#231f20] font-medium mb-2 group-hover:text-[#b85d19] transition-colors">
                    {step.title}
                  </h3>

                  {/* Description */}
                  <p className="text-[#6f665e] text-xs sm:text-sm leading-relaxed max-w-[210px]">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </section>
  );
}
