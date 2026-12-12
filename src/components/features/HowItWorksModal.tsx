import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, CheckCircle2, Database, ShieldAlert, X } from 'lucide-react';

interface HowItWorksModalProps {
  open: boolean;
  onClose: () => void;
}

export function HowItWorksModal({ open, onClose }: HowItWorksModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="how-it-works-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
            className="glass-panel-elevated rounded-3xl max-w-3xl w-full p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto dark-scrollbar"
          >
            <div className="flex items-start justify-between gap-4 border-b border-subtle pb-4">
              <div>
                <div className="inline-flex items-center gap-2 text-xs uppercase tracking-wider text-[#0284C7] dark:text-[#4CC9F0] font-semibold">
                  <BookOpen className="w-4 h-4" />
                  <span>Architecture &amp; Methodology</span>
                </div>
                <h2 id="how-it-works-title" className="font-display text-2xl font-bold text-ink mt-1">
                  How AirAware Works (For Judges &amp; Engineers)
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close How It Works"
                className="p-2 rounded-xl bg-subcard border border-subtle text-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-5 text-sm text-muted leading-relaxed">
              <section className="space-y-2">
                <h3 className="font-display font-bold text-base text-[#059669] dark:text-[#3EF2B5] flex items-center gap-2">
                  <Database className="w-4 h-4" />
                  <span>1. Data Provenance: Modelled vs. Measured vs. Predicted</span>
                </h3>
                <ul className="space-y-2 pl-1">
                  <li>
                    <strong className="text-ink">Modelled (Open-Meteo CAMS):</strong> Hourly PM₂.₅,
                    PM₁₀, NO₂, SO₂, O₃, and CO come from the Copernicus Atmosphere Monitoring Service
                    gridded model via Open-Meteo (5 past days + 4 forecast days), paired with
                    Open-Meteo wind, humidity, and temperature.
                  </li>
                  <li>
                    <strong className="text-ink">Measured (Optional data.gov.in CPCB Stations):</strong>{' '}
                    When a user enters a free <code>data.gov.in</code> key, AirAware queries resource{' '}
                    <code>3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69</code>. Per CPCB API docs,{' '}
                    <code>pollutant_avg</code> is already a <strong>0–500 CPCB sub-index</strong>—not
                    a raw concentration in µg/m³—so station AQI is computed strictly as{' '}
                    <code>max(sub-index)</code>.
                  </li>
                  <li>
                    <strong className="text-ink">Predicted (In-Browser Ridge Regression):</strong> A
                    7-feature Ridge Regression (PM₂.₅ lags, wind, humidity, temperature, cyclical
                    hour) trains locally in your browser on earlier days and predicts 24h ahead.
                  </li>
                  <li>
                    <strong className="text-ink">Ask AirAware (Gemini + App Check):</strong> Uses
                    Firebase AI Logic (free tier) protected by Firebase App Check so zero Gemini keys
                    live in client code, grounded strictly to on-screen numbers.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h3 className="font-display font-bold text-base text-[#0284C7] dark:text-[#4CC9F0] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>2. Official Indian National AQI (CPCB) Calculation</span>
                </h3>
                <p>
                  Implemented in <code>src/lib/aqi.ts</code> and verified at exact boundary
                  transitions in <code>src/lib/aqi.test.ts</code>:
                </p>
                <ul className="space-y-1.5 pl-1">
                  <li>
                    • <strong className="text-ink">Averaging windows:</strong> Trailing 24-hour mean
                    for PM₂.₅, PM₁₀, NO₂, SO₂; trailing 8-hour mean for O₃ and CO.
                  </li>
                  <li>
                    • <strong className="text-ink">CO conversion:</strong> Open-Meteo reports CO in
                    µg/m³; AirAware divides by 1,000 to convert to mg/m³ before applying CPCB
                    brackets (0–1.0, 1.1–2.0, 2.1–10, 10.1–17, 17.1–34, &gt;34 mg/m³).
                  </li>
                  <li>
                    • <strong className="text-ink">Overall AQI:</strong> Maximum sub-index across
                    available pollutants; flags whether CPCB’s ≥3 pollutants (including PM₂.₅ or
                    PM₁₀) rule is satisfied.
                  </li>
                </ul>
              </section>

              <section className="space-y-2">
                <h3 className="font-display font-bold text-base text-[#E14B32] dark:text-[#FF7A66] flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4" />
                  <span>3. Honest Backtest &amp; Known Limitations</span>
                </h3>
                <ul className="space-y-1.5 pl-1">
                  <li>
                    • <strong className="text-ink">48h Unseen Backtest:</strong> We withhold the most
                    recent 48 hours from training, measure out-of-sample MAE and RMSE, and compare
                    directly against a naive <strong>“Same as Yesterday” (t − 24h)</strong> baseline.
                  </li>
                  <li>
                    • <strong className="text-ink">Grid vs. Curbside:</strong> Gridded CAMS values
                    represent regional averages and can under-read hyperlocal traffic or firecracker
                    spikes unless paired with a nearby CPCB station key.
                  </li>
                  <li>
                    • <strong className="text-ink">Estimates clearly marked:</strong> Cause
                    attribution (<em>Why Is It Polluted?</em>) and cigarette equivalents (PM₂.₅ / 22
                    Berkeley Earth heuristic) are explicitly labelled as estimates.
                  </li>
                </ul>
              </section>
            </div>

            <div className="flex justify-end pt-3 border-t border-subtle">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-[#059669] text-white font-display font-semibold text-xs hover:brightness-105"
              >
                Back to Air Window
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
