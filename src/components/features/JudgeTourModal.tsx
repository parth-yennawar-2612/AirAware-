import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, PlayCircle, X } from 'lucide-react';
import type { QuestionKey } from '../../App';

interface JudgeTourModalProps {
  open: boolean;
  onClose: () => void;
  onNavigateQuestion: (q: QuestionKey) => void;
  onScrubOffset: (offsetHours: number) => void;
}

const TOUR_STEPS: Array<{
  title: string;
  duration: string;
  summary: string;
  highlight: string;
  question?: QuestionKey;
  dialOffset?: number;
}> = [
  {
    title: '1. The Air Window (5-Second Verdict)',
    duration: '0:00 – 0:06',
    summary:
      'Instead of a noisy dashboard, users look out an illustrated daylight skyline window. Distant buildings visibly dissolve into haze as CPCB AQI climbs, paired with a plain-language verdict in English, Hindi, or Marathi.',
    highlight: 'Try switching EN / हिं / मर or Light / Dark in the top bar.',
    dialOffset: 0,
  },
  {
    title: '2. Circular Time Dial (-24h to +72h)',
    duration: '0:06 – 0:12',
    summary:
      'Drag the circular dial from yesterday (-24h) into the next 3 days (+72h). Lighting, skyline visibility, particles, and every health verdict update smoothly together.',
    highlight: 'Previewing +18h forecast in the Air Window…',
    dialOffset: 18,
  },
  {
    title: '3. Three Plain Questions + Activity Planner',
    duration: '0:12 – 0:18',
    summary:
      'All analytics live behind three human questions: "Can I go outside?", "Why is the air like this?", and "What happens next?". Tap Walking, Cycling, or School Run for the safest outdoor window.',
    highlight: 'Opening "Can I go outside?" panel.',
    question: 'outside',
    dialOffset: 0,
  },
  {
    title: '4. Ask AirAware (Gemini + App Check) & CPCB Accuracy',
    duration: '0:18 – 0:24',
    summary:
      'Ask AirAware uses Firebase AI Logic + App Check (no Gemini key in code) grounded strictly to on-screen data, alongside exact CPCB boundary rules and optional data.gov.in measured stations.',
    highlight: 'Opening "Why is the air like this?" panel.',
    question: 'why',
  },
  {
    title: '5. 48h Unseen Backtest, City Duel & UN SDGs',
    duration: '0:24 – 0:30',
    summary:
      'Our in-browser model is backtested on 48 unseen hours and compared honestly against a "Same as Yesterday" baseline. Plus: City Duel, Google Maps links, SDG 3/11/13 impact, and PNG Share Card.',
    highlight: 'Opening "What happens next?" panel.',
    question: 'next',
  },
];

export function JudgeTourModal({
  open,
  onClose,
  onNavigateQuestion,
  onScrubOffset,
}: JudgeTourModalProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!open) {
      setStep(0);
      return;
    }
    const current = TOUR_STEPS[step];
    if (current.question) onNavigateQuestion(current.question);
    if (typeof current.dialOffset === 'number') onScrubOffset(current.dialOffset);
  }, [open, step, onNavigateQuestion, onScrubOffset]);

  const current = TOUR_STEPS[step];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 280, damping: 26 }}
          className="fixed inset-x-0 bottom-4 z-50 px-4 flex justify-center pointer-events-none"
          role="dialog"
          aria-label="30-second guided tour for judges"
        >
          <div className="pointer-events-auto glass-panel-elevated rounded-3xl max-w-2xl w-full p-5 sm:p-6 border border-[#059669]/45 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#059669] dark:text-[#3EF2B5]">
                  <PlayCircle className="w-4 h-4" />
                  <span>30-Second Judge Tour · {current.duration}</span>
                </div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-ink mt-1">
                  {current.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  onScrubOffset(0);
                  onClose();
                }}
                aria-label="Close judge tour"
                className="p-2 rounded-xl bg-subcard border border-subtle text-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-muted leading-relaxed">{current.summary}</p>
            <div className="text-xs text-[#0284C7] dark:text-[#4CC9F0] font-medium">
              {current.highlight}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-subtle">
              <div className="flex items-center gap-1.5" aria-label="Tour progress">
                {TOUR_STEPS.map((s, idx) => (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => setStep(idx)}
                    aria-label={`Go to tour step ${idx + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      idx === step ? 'w-7 bg-[#059669]' : 'w-2 bg-subtle'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  disabled={step === 0}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-subcard border border-subtle text-xs font-semibold text-ink disabled:opacity-40"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>

                {step < TOUR_STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => s + 1)}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#059669] text-white font-display font-semibold text-xs hover:brightness-105"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onScrubOffset(0);
                      onClose();
                    }}
                    className="px-4 py-2 rounded-xl bg-[#059669] text-white font-display font-semibold text-xs hover:brightness-105"
                  >
                    Finish Tour
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
