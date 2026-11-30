import React from "react";
import GetStarted from "./GetStarted";
import { BsStars } from "react-icons/bs";

const chips = ["PDF", "DOCX", "TXT", "Any article URL", "Up to 10 MB"];

const Hero = () => {
  return (
    <section className="w-full">
      <div className="max-w-[1200px] mx-auto px-4 md:px-8 pt-8 pb-14 md:pt-14 md:pb-20 flex flex-wrap items-center gap-12 lg:gap-14">
        <div className="flex-[1_1_440px] min-w-0 flex flex-col items-start gap-6">
          <span className="eyebrow">Documents + links + notes</span>

          <h1 className="font-display font-bold text-[44px] leading-[1.02] md:text-[68px] tracking-[-0.035em] text-balance">
            Understand Anything,{" "}
            <em className="not-italic text-violet bg-[linear-gradient(transparent_70%,var(--amber)_70%_92%,transparent_92%)]">
              Instantly.
            </em>
          </h1>

          <p className="text-lg leading-relaxed text-ink2 max-w-[540px]">
            Upload documents or share links — our intelligent workspace lets you
            ask questions, take notes, and extract insights directly from your
            content. Whether it&apos;s a PDF, article, or report, turn
            information into clarity in seconds.
          </p>

          <div className="flex flex-wrap gap-3">
            <GetStarted className="button !h-12 !px-6 !text-[15px]" withArrow />
            <a
              href="#how"
              className="button-secondary !h-12 !px-6 !text-[15px]"
            >
              See how it works
            </a>
          </div>

          <div className="flex flex-wrap gap-2">
            {chips.map((chip) => (
              <span
                key={chip}
                className="font-mono text-xs px-2.5 py-1.5 rounded-lg border border-line bg-surface text-ink2"
              >
                {chip}
              </span>
            ))}
          </div>
        </div>

        {/* Product preview */}
        <div className="flex-[1_1_480px] min-w-0">
          <div
            className="bg-surface border border-line rounded-[18px] overflow-hidden"
            style={{ boxShadow: "0 40px 80px -30px rgba(40,20,110,.35)" }}
          >
            <div className="flex items-center gap-2 px-4 py-3 border-b border-line bg-[#fbfafe]">
              <span className="w-2.5 h-2.5 rounded-full bg-line" />
              <span className="w-2.5 h-2.5 rounded-full bg-line" />
              <span className="w-2.5 h-2.5 rounded-full bg-line" />
              <b className="ml-3 text-[13px] font-semibold">
                Q3 market report.pdf
              </b>
            </div>

            <div className="flex min-h-[380px]">
              <div className="flex-1 min-w-0 p-5">
                <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink2 mb-3.5">
                  Source
                </div>
                {[92, 100, 84, 96, 70].map((w, i) => (
                  <div
                    key={i}
                    className={`h-2 rounded mb-2.5 ${
                      i === 2 || i === 3 ? "bg-highlight" : "bg-[#ece9f6]"
                    }`}
                    style={{ width: `${w}%` }}
                  />
                ))}
                <div className="mt-5" />
                {[100, 88, 94, 60].map((w, i) => (
                  <div
                    key={i}
                    className="h-2 rounded mb-2.5 bg-[#ece9f6]"
                    style={{ width: `${w}%` }}
                  />
                ))}
              </div>

              <div className="flex-1 min-w-0 p-5 border-l border-line">
                <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink2 mb-3.5">
                  Your notes
                </div>
                <h4 className="font-display font-bold text-lg mb-2">
                  Key takeaways
                </h4>
                <p className="text-[13px] leading-relaxed text-ink2">
                  Subscription revenue grew faster than ad revenue across all
                  three regions.
                </p>
                <div className="mt-3.5 rounded-xl border border-[#d9cef8] bg-violet-soft px-3.5 py-3">
                  <small className="flex items-center gap-1.5 text-[11px] font-semibold text-violet mb-1.5">
                    <BsStars /> AI answer
                  </small>
                  <p className="text-[13px] leading-relaxed text-ink">
                    Growth was driven by annual plans, which rose 18% quarter
                    over quarter.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
