import { Leaf, Shield } from 'lucide-react';
import type { PollutantId } from '../../lib/aqi';
import { GlassPanel } from '../GlassPanel';

interface ActionsSectionProps {
  predominantPollutant: PollutantId | null;
}

export function ActionsSection({ predominantPollutant }: ActionsSectionProps) {
  const isCoarseDust = predominantPollutant === 'pm10';

  const personalActions = [
    {
      title: 'Time workouts around Forecast windows',
      detail:
        'Use the Circular Time Dial or Activity Planner to shift walks and outdoor runs away from early-morning inversion and evening rush peaks.',
    },
    {
      title: 'Seal check an N95 / FFP2 mask',
      detail:
        'Pinch the nose bridge so air flows through the filter rather than leaking around the sides. Surgical and cloth masks do not stop PM₂.₅.',
    },
    {
      title: 'Damp-clean instead of dry sweeping',
      detail:
        'Dry brooms kick settled particulate matter back into breathing height. Wet mopping and microfiber cloths trap indoor dust.',
    },
    {
      title: 'Keep indoor combustion zero',
      detail:
        'Run kitchen exhaust fans while cooking and avoid incense, mosquito coils, or indoor candles on high-AQI evenings.',
    },
  ];

  const emissionActions = [
    {
      title: isCoarseDust
        ? 'Suppress & report uncovered construction dust'
        : 'Switch short solo trips to metro, bus, or carpool',
      detail: isCoarseDust
        ? 'PM₁₀ is currently dominant here—water sprinkling, covered debris transport, and municipal dust complaints directly cut coarse particulates.'
        : 'Tailpipe exhaust is a major source of urban PM₂.₅ and NO₂. Combining errands or riding transit trims cold-start emissions.',
    },
    {
      title: 'Turn off engines at signals > 20 seconds',
      detail:
        'Idling traffic spikes street-level CO and NO₂ right at pedestrian and child breathing height.',
    },
    {
      title: 'Never burn leaves, trash, or packaging',
      detail:
        'Open garbage and leaf fires release dense, toxic PM₂.₅ and dioxins—compost or use municipal collection instead.',
    },
    {
      title: 'Maintain tyre pressure & clean air filters',
      detail:
        'Well-tuned engines and proper tyre pressure lower fuel burn and brake/tyre wear particulates.',
    },
  ];

  return (
    <section id="what-can-i-do" className="py-4">
      <div className="mb-5">
        <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[#059669] dark:text-[#3EF2B5] font-semibold">
          <Leaf className="w-3.5 h-3.5" />
          What Can I Do?
        </span>
        <h3 className="font-display text-xl sm:text-2xl font-bold text-ink mt-1">
          Practical steps for today and every week
        </h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <GlassPanel className="p-6 space-y-5 border-t-2 border-t-[#0284C7]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#0284C7]/15 text-[#0284C7] dark:text-[#4CC9F0]">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-display text-lg font-bold text-ink">Reduce Personal Exposure</h4>
              <p className="text-xs text-muted">Immediate protection for your lungs</p>
            </div>
          </div>

          <ul className="space-y-3.5">
            {personalActions.map((item) => (
              <li key={item.title} className="space-y-1">
                <div className="font-display font-semibold text-sm text-ink">{item.title}</div>
                <p className="text-sm text-muted leading-relaxed">{item.detail}</p>
              </li>
            ))}
          </ul>
        </GlassPanel>

        <GlassPanel className="p-6 space-y-5 border-t-2 border-t-[#059669]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#059669]/15 text-[#059669] dark:text-[#3EF2B5]">
              <Leaf className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-display text-lg font-bold text-ink">Reduce Shared Pollution</h4>
              <p className="text-xs text-muted">Lower emissions at the source</p>
            </div>
          </div>

          <ul className="space-y-3.5">
            {emissionActions.map((item) => (
              <li key={item.title} className="space-y-1">
                <div className="font-display font-semibold text-sm text-ink">{item.title}</div>
                <p className="text-sm text-muted leading-relaxed">{item.detail}</p>
              </li>
            ))}
          </ul>
        </GlassPanel>
      </div>
    </section>
  );
}
