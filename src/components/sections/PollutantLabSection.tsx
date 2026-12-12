import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Atom, Info } from 'lucide-react';
import {
  CPCB_POLLUTANTS,
  POLLUTANT_ORDER,
  type CpcbAqiResult,
  type PollutantId,
} from '../../lib/aqi';
import { GlassPanel } from '../GlassPanel';

interface PollutantLabSectionProps {
  aqiResult: CpcbAqiResult;
}

const PARTICLE_OFFSETS: Record<PollutantId, { x: string; y: string; duration: number; delay: number }> = {
  pm2_5: { x: '22%', y: '25%', duration: 5.2, delay: 0 },
  pm10: { x: '64%', y: '22%', duration: 6.1, delay: 0.4 },
  no2: { x: '38%', y: '52%', duration: 4.8, delay: 0.8 },
  so2: { x: '75%', y: '48%', duration: 5.7, delay: 0.2 },
  o3: { x: '20%', y: '72%', duration: 4.5, delay: 1.0 },
  co: { x: '60%', y: '74%', duration: 6.4, delay: 0.6 },
};

export function PollutantLabSection({ aqiResult }: PollutantLabSectionProps) {
  const defaultPollutant: PollutantId = aqiResult.predominantPollutant ?? 'pm2_5';
  const [selectedId, setSelectedId] = useState<PollutantId>(defaultPollutant);

  const def = CPCB_POLLUTANTS[selectedId];
  const reading = aqiResult.readings[selectedId];
  const subColor = reading.category?.color ?? '#0284C7';

  return (
    <section id="pollutant-lab" className="py-4">
      <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[#0284C7] dark:text-[#4CC9F0] font-semibold">
            <Atom className="w-3.5 h-3.5" />
            Pollutant Lab
          </span>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-ink mt-1">
            What is floating in the air?
          </h3>
        </div>
        <p className="text-xs sm:text-sm text-muted max-w-md">
          Each particle scales with its CPCB sub-index. Tap any pollutant to inspect its averaging
          window, urban sources, and health impact.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <GlassPanel className="lg:col-span-7 p-4 sm:p-5 flex flex-col justify-between min-h-[390px]">
          <div className="relative flex-1 min-h-[310px] rounded-2xl bg-subcard border border-subtle overflow-hidden">
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
                backgroundSize: '28px 28px',
              }}
            />

            {POLLUTANT_ORDER.map((id) => {
              const pReading = aqiResult.readings[id];
              const pColor = pReading.category?.color ?? '#0284C7';
              const sub = pReading.subIndex ?? 20;
              const sizePx = Math.round(58 + Math.min(400, sub) * 0.14);
              const isSelected = selectedId === id;
              const pos = PARTICLE_OFFSETS[id];

              return (
                <motion.button
                  key={id}
                  type="button"
                  onClick={() => setSelectedId(id)}
                  aria-pressed={isSelected}
                  aria-label={`Inspect ${pReading.label}, sub-index ${pReading.subIndex ?? 'unavailable'}`}
                  style={{
                    left: pos.x,
                    top: pos.y,
                    width: `${sizePx}px`,
                    height: `${sizePx}px`,
                    borderColor: isSelected ? 'var(--text-main)' : `${pColor}aa`,
                    background: `radial-gradient(circle at 32% 32%, ${pColor}88, ${pColor}33 72%, transparent)`,
                    boxShadow: isSelected
                      ? `0 0 0 3px ${pColor}55, 0 0 28px ${pColor}55`
                      : `0 0 18px -6px ${pColor}55`,
                  }}
                  animate={{
                    y: [-6, 7, -6],
                    x: [-4, 4, -4],
                  }}
                  transition={{
                    duration: pos.duration,
                    delay: pos.delay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.96 }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 flex flex-col items-center justify-center text-center transition-shadow cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#059669]"
                >
                  <span className="font-display font-bold text-xs sm:text-sm text-ink leading-none">
                    {pReading.chemicalFormula}
                  </span>
                  <span className="text-[10px] font-bold tabular-nums mt-0.5 text-ink/90">
                    {pReading.subIndex !== null ? `AQI ${pReading.subIndex}` : 'N/A'}
                  </span>
                </motion.button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {POLLUTANT_ORDER.map((id) => {
              const r = aqiResult.readings[id];
              const active = selectedId === id;
              const col = r.category?.color ?? '#0284C7';
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedId(id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all flex items-center gap-2 ${
                    active
                      ? 'bg-ink/10 border-ink/40 text-ink font-semibold shadow-sm'
                      : 'bg-subcard border-subtle text-muted hover:text-ink'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: col }}
                    aria-hidden="true"
                  />
                  <span>{r.chemicalFormula}</span>
                  <span className="tabular-nums opacity-75">
                    {r.subIndex !== null ? r.subIndex : '—'}
                  </span>
                </button>
              );
            })}
          </div>
        </GlassPanel>

        <GlassPanel elevated className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between">
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedId}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="space-y-4 flex-1 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium uppercase tracking-wider text-muted">
                      {def.averagingHours}-Hour CPCB Averaging Period
                    </div>
                    <h4 className="font-display text-xl sm:text-2xl font-bold text-ink mt-0.5">
                      {def.chemicalFormula}{' '}
                      <span className="text-sm font-normal text-muted">· {def.plainName}</span>
                    </h4>
                  </div>
                  <span
                    className="px-3 py-1 rounded-full text-xs font-bold shrink-0"
                    style={{
                      backgroundColor: subColor,
                      color: reading.category?.textColor ?? '#07131F',
                    }}
                  >
                    {reading.category?.name ?? 'N/A'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-2xl bg-subcard border border-subtle">
                    <div className="text-xs text-muted">{def.averagingHours}h Avg (for AQI)</div>
                    <div className="font-display text-xl font-bold tabular-nums text-ink mt-1">
                      {reading.averagedValue !== null
                        ? `${reading.averagedValue.toFixed(selectedId === 'co' ? 2 : 1)} `
                        : '— '}
                      <span className="text-xs font-normal text-muted">{def.unit}</span>
                    </div>
                    <div className="text-[11px] text-muted mt-0.5">
                      Hourly now:{' '}
                      {reading.instantValue !== null
                        ? `${reading.instantValue.toFixed(selectedId === 'co' ? 2 : 1)} ${def.unit}`
                        : '—'}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-subcard border border-subtle">
                    <div className="text-xs text-muted">CPCB Sub-Index</div>
                    <div
                      className="font-display text-xl font-bold tabular-nums mt-1"
                      style={{ color: subColor }}
                    >
                      {reading.subIndex !== null ? reading.subIndex : '—'}
                      <span className="text-xs font-normal text-muted"> / 500</span>
                    </div>
                    <div className="mt-2 h-1.5 rounded-full bg-ink/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(100, ((reading.subIndex ?? 0) / 500) * 100)}%`,
                          backgroundColor: subColor,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {selectedId === 'co' && reading.rawInstantUgM3 != null && (
                  <div className="flex items-start gap-2 text-xs text-[#0284C7] dark:text-[#4CC9F0] bg-[#0284C7]/10 border border-[#0284C7]/25 rounded-xl px-3 py-2">
                    <Info className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Open-Meteo reports CO as{' '}
                      <strong className="tabular-nums">
                        {Math.round(reading.rawInstantUgM3)} µg/m³
                      </strong>
                      . AirAware converts it (÷ 1,000) to{' '}
                      <strong className="tabular-nums">
                        {(reading.rawInstantUgM3 / 1000).toFixed(2)} mg/m³
                      </strong>{' '}
                      for CPCB breakpoints.
                    </span>
                  </div>
                )}

                <div>
                  <h5 className="text-xs uppercase tracking-wider text-muted font-semibold mb-2">
                    Common Sources
                  </h5>
                  <ul className="space-y-1.5 text-sm text-ink/90">
                    {def.sources.map((src) => (
                      <li key={src} className="flex items-start gap-2">
                        <span
                          className="w-1.5 h-1.5 rounded-full mt-2 shrink-0"
                          style={{ backgroundColor: subColor }}
                          aria-hidden="true"
                        />
                        <span>{src}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-3 border-t border-subtle">
                <h5 className="text-xs uppercase tracking-wider text-muted font-semibold mb-1">
                  Health Effects
                </h5>
                <p className="text-sm text-muted leading-relaxed">{def.healthEffects}</p>
              </div>
            </motion.div>
          </AnimatePresence>
        </GlassPanel>
      </div>
    </section>
  );
}
