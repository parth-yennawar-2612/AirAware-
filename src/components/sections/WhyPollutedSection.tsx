import { useMemo } from 'react';
import { ArrowDownRight, ArrowUpRight, HelpCircle, Minus } from 'lucide-react';
import type { HourlyDataPoint } from '../../lib/api';
import { estimatePollutionFactors } from '../../lib/attribution';
import { GlassPanel } from '../GlassPanel';

interface WhyPollutedSectionProps {
  activePoint: HourlyDataPoint;
  utcOffsetSeconds: number;
}

export function WhyPollutedSection({ activePoint, utcOffsetSeconds }: WhyPollutedSectionProps) {
  const factors = useMemo(
    () => estimatePollutionFactors(activePoint, utcOffsetSeconds),
    [activePoint, utcOffsetSeconds]
  );

  const pmRatio =
    activePoint.pm2_5 !== null && activePoint.pm10 !== null && activePoint.pm10 > 0
      ? Math.min(1, activePoint.pm2_5 / activePoint.pm10)
      : null;

  return (
    <section id="why-polluted" className="py-4">
      <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[#E14B32] dark:text-[#FF7A66] font-semibold">
            <HelpCircle className="w-3.5 h-3.5" />
            Why Is It Polluted?
          </span>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-ink mt-1">
            Meteorology &amp; chemical ratio clues
          </h3>
        </div>

        <span className="inline-flex items-center self-start md:self-auto px-3 py-1 rounded-full bg-[#E14B32]/12 border border-[#E14B32]/30 text-[#E14B32] dark:text-[#FF7A66] text-xs font-semibold">
          Heuristic estimates, not lab source apportionment
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <GlassPanel className="lg:col-span-4 p-5 space-y-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-muted font-semibold">
              Particle Size Fingerprint
            </div>
            <h4 className="font-display text-lg font-bold text-ink mt-1">
              Fine Smoke vs. Coarse Dust
            </h4>
            <p className="text-xs text-muted mt-1 leading-relaxed">
              Comparing PM₂.₅ to total PM₁₀ helps distinguish tailpipe/biomass smoke from road and
              construction dust.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-subcard border border-subtle space-y-3">
            <div className="flex justify-between text-xs">
              <span className="text-[#0284C7] dark:text-[#4CC9F0] font-semibold">
                Fine Combustion (PM₂.₅)
              </span>
              <span className="font-display font-bold tabular-nums text-ink">
                {pmRatio !== null ? `${Math.round(pmRatio * 100)}%` : '—'}
              </span>
            </div>
            <div className="h-3 rounded-full bg-ink/10 overflow-hidden flex">
              <div
                className="h-full bg-[#0284C7] transition-all duration-300"
                style={{ width: `${pmRatio !== null ? pmRatio * 100 : 50}%` }}
              />
              <div
                className="h-full bg-[#FACC15] transition-all duration-300"
                style={{ width: `${pmRatio !== null ? (1 - pmRatio) * 100 : 50}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-muted tabular-nums">
              <span>PM₂.₅: {activePoint.pm2_5?.toFixed(1) ?? '—'} µg/m³</span>
              <span>PM₁₀: {activePoint.pm10?.toFixed(1) ?? '—'} µg/m³</span>
            </div>
          </div>
        </GlassPanel>

        <div className="lg:col-span-8 space-y-3">
          {factors.map((f) => {
            const isIncreasing = f.impact === 'increasing';
            const isMitigating = f.impact === 'mitigating';
            const badgeColor = isIncreasing
              ? '#E14B32'
              : isMitigating
                ? '#059669'
                : '#0284C7';

            return (
              <GlassPanel key={f.id} className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-subcard text-muted">
                      Estimate · {f.signalLabel}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 text-xs font-semibold"
                      style={{ color: badgeColor }}
                    >
                      {isIncreasing ? (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      ) : isMitigating ? (
                        <ArrowDownRight className="w-3.5 h-3.5" />
                      ) : (
                        <Minus className="w-3.5 h-3.5" />
                      )}
                      {isIncreasing
                        ? 'Worsens accumulation'
                        : isMitigating
                          ? 'Helps disperse'
                          : 'Balanced'}
                    </span>
                  </div>

                  <h4 className="font-display text-base sm:text-lg font-bold text-ink">
                    {f.title}
                  </h4>
                  <p className="text-sm text-muted leading-relaxed">{f.summary}</p>
                  <div className="text-xs text-muted tabular-nums">{f.evidence}</div>
                </div>

                <div className="sm:w-28 shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-2">
                  <span
                    className="font-display text-2xl font-bold tabular-nums"
                    style={{ color: badgeColor }}
                  >
                    {f.strength}%
                  </span>
                  <span className="text-[11px] text-muted">Signal strength</span>
                </div>
              </GlassPanel>
            );
          })}
        </div>
      </div>
    </section>
  );
}
