import Features from "./components/landingPage/Features";
import Hero from "./components/landingPage/Hero";
import Navbar from "./components/Navbar";
import Footer from "./components/landingPage/Footer";
import GetStarted from "./components/landingPage/GetStarted";

const steps = [
  {
    title: "Add your source",
    body: "Create a note, then upload a PDF, DOCX or TXT file, or paste a link. Deanote reads it and gets it ready.",
  },
  {
    title: "Highlight a question",
    body: "Type or select a question in your note and press the sparkle. The answer lands in your note, in context.",
  },
  {
    title: "Keep or export it",
    body: "Edit freely, with changes saved automatically. Download the note as a PDF, or the original source file.",
  },
];

export default function Home() {
  return (
    <div className="w-full min-h-screen flex flex-col">
      <Navbar />

      <Hero />
      <Features />

      <section id="how" className="w-full py-16 md:py-[88px]">
        <div className="max-w-[1200px] mx-auto px-4 md:px-8">
          <div className="flex flex-col items-start gap-3.5 max-w-[640px] mb-11">
            <span className="eyebrow">How it works</span>
            <h2 className="font-display font-bold text-[32px] md:text-[44px] leading-[1.05] tracking-[-0.03em] text-balance">
              From a file to a finished note in three steps.
            </h2>
          </div>

          <ol className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-[18px]">
            {steps.map((step, index) => (
              <li
                key={step.title}
                className="flex flex-col gap-3 pt-5 border-t-2 border-ink"
              >
                <span className="font-mono text-[13px] text-violet">
                  STEP {index + 1}
                </span>
                <h3 className="font-display font-bold text-2xl tracking-tight">
                  {step.title}
                </h3>
                <p className="text-[15px] leading-relaxed text-ink2">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="w-full px-4 md:px-8 pb-6">
        <div className="max-w-[1200px] mx-auto bg-deep text-white rounded-[28px] px-6 py-12 md:px-12 md:py-[72px] flex flex-col items-center text-center gap-7">
          <h2 className="font-display font-bold text-[32px] md:text-[44px] leading-[1.05] tracking-[-0.03em] max-w-[760px] text-balance">
            Gain <span className="text-amber">Knowledge</span> and{" "}
            <span className="text-amber">Insights</span> in{" "}
            <span className="text-amber">Quick</span> Fashion.
          </h2>

          <GetStarted className="inline-flex items-center justify-center h-12 px-6 rounded-xl bg-amber text-ink text-[15px] font-semibold cursor-pointer hover:brightness-105 transition-all" />
        </div>
      </section>

      <Footer />
    </div>
  );
}
