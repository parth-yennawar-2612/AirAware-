import { Cigarette, Info } from 'lucide-react';
import { GlassPanel } from '../GlassPanel';

interface BreathMeterSectionProps {
  pm25Averaged: number | null;
  pm25Hourly: number | null;
}

export function BreathMeterSection({ pm25Averaged, pm25Hourly }: BreathMeterSectionProps) {
  const pm25 = pm25Averaged ?? pm25Hourly;
  const cigarettesPerDay = pm25 !== null ? pm25 / 22 : null;
  const visualSticks = cigarettesPerDay !== null ? Math.min(12, Math.ceil(cigarettesPerDay)) : 0;

  return (
    <section id="breath-meter" className="py-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <GlassPanel elevated className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[#E14B32] dark:text-[#FF7A66] font-semibold">
              <Cigarette className="w-3.5 h-3.5" />
              Breath Meter
            </span>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-ink">
              What today’s PM₂.₅ feels like in cigarette terms
            </h3>
          </div>

          <div className="my-6 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div>
              <div className="font-display text-5xl sm:text-6xl font-bold tabular-nums text-[#E14B32] dark:text-[#FF7A66]">
                {cigarettesPerDay !== null ? `~${cigarettesPerDay.toFixed(1)}` : '—'}
              </div>
              <div className="text-sm text-muted mt-1">
                approximate cigarette equivalents / 24h outdoor breathing
              </div>
            </div>

            <div className="text-left sm:text-right text-xs text-muted tabular-nums space-y-1">
              <div>
                Weekly estimate:{' '}
                <strong className="text-ink">
                  {cigarettesPerDay !== null ? `~${(cigarettesPerDay * 7).toFixed(1)}` : '—'}
                </strong>
              </div>
              <div>
                Based on 24h PM₂.₅:{' '}
                <strong className="text-[#0284C7] dark:text-[#4CC9F0]">
                  {pm25 !== null ? `${pm25.toFixed(1)} µg/m³` : '—'}
                </strong>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap gap-2" aria-hidden="true">
              {Array.from({ length: Math.max(1, visualSticks) }).map((_, idx) => {
                const whole = cigarettesPerDay !== null ? Math.floor(cigarettesPerDay) : 0;
                const frac = cigarettesPerDay !== null ? cigarettesPerDay - whole : 0;
                const fillPct =
                  idx < whole ? 100 : idx === whole ? Math.max(12, Math.round(frac * 100)) : 0;

                return (
                  <div
                    key={idx}
                    className="h-3.5 w-12 rounded-full bg-ink/10 overflow-hidden flex border border-subtle"
                  >
                    <div className="h-full w-3 bg-[#FACC15] shrink-0" />
                    <div
                      className="h-full bg-[#E14B32] transition-all"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] text-muted">
              Each segment scales up to 12 daily equivalents; actual inhaled dose depends on indoor
              air quality and exertion.
            </p>
          </div>
        </GlassPanel>

        <GlassPanel className="lg:col-span-5 p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#0284C7] dark:text-[#4CC9F0] font-semibold">
              <Info className="w-4 h-4" />
              <span>Assumption &amp; Limitations</span>
            </div>
            <h4 className="font-display text-lg font-bold text-ink">
              22 µg/m³ PM₂.₅ ≈ 1 cigarette per day
            </h4>
            <p className="text-sm text-muted leading-relaxed">
              This rule of thumb comes from <strong className="text-ink">Berkeley Earth (2015)</strong>,
              which compared long-term mortality risk curves of ambient PM₂.₅ exposure against
              active cigarette smoking.
            </p>
          </div>

          <ul className="space-y-2 text-xs text-muted border-t border-subtle pt-4">
            <li>• It compares statistical health risk, not identical chemical composition.</li>
            <li>• Assumes continuous 24-hour outdoor exposure at ambient PM₂.₅ levels.</li>
            <li>• Heavy exercise increases minute ventilation and inhaled particle load.</li>
          </ul>
        </GlassPanel>
      </div>
    </section>
  );
}
