import { features } from "@/app/definitions";
import React from "react";

// Bento layout: two wide cards, three standard cards, one full-width card
const spanFor = (index: number) =>
  index < 2
    ? "md:col-span-3"
    : index === features.length - 1
    ? "md:col-span-6"
    : "md:col-span-2";

const Features: React.FC = () => {
  return (
    <section
      id="features"
      className="w-full bg-surface border-y border-line py-16 md:py-[88px]"
    >
      <div className="max-w-[1200px] mx-auto px-4 md:px-8">
        <div className="flex flex-col items-start gap-3.5 max-w-[640px] mb-11">
          <span className="eyebrow">Features</span>
          <h2 className="font-display font-bold text-[32px] md:text-[44px] leading-[1.05] tracking-[-0.03em] text-balance">
            Everything you need to read less and know more.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-4 md:gap-[18px]">
          {features.map((feature, index) => {
            const dark = index === 0;
            const wide = index === features.length - 1;

            return (
              <div
                key={feature.title}
                className={`${spanFor(index)} min-w-0 rounded-[20px] p-7 flex gap-3 border ${
                  wide ? "flex-col md:flex-row md:items-center md:gap-5" : "flex-col"
                } ${
                  dark
                    ? "bg-deep text-white border-deep"
                    : "bg-surface border-line"
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl grid place-items-center text-xl shrink-0 ${
                    dark
                      ? "bg-white/10 text-white"
                      : "bg-violet-soft text-violet"
                  }`}
                >
                  {feature.icon}
                </div>

                <div className="min-w-0">
                  <h3 className="font-display font-bold text-xl leading-tight tracking-tight">
                    {feature.title}
                  </h3>

                  <p
                    className={`text-[15px] leading-relaxed mt-2 ${
                      dark ? "text-[#c9c2e8]" : "text-ink2"
                    }`}
                  >
                    {feature.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Features;
