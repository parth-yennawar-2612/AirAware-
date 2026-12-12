import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { HeartPulse, ShieldCheck } from 'lucide-react';
import type { AqiCategoryName } from '../../lib/aqi';
import { GlassPanel } from '../GlassPanel';

type PersonaId = 'child' | 'adult' | 'elderly' | 'asthma' | 'worker';

interface PersonaConfig {
  id: PersonaId;
  label: string;
  subtitle: string;
}

const PERSONAS: PersonaConfig[] = [
  { id: 'child', label: 'Child', subtitle: 'Developing lungs & higher breathing rate' },
  { id: 'adult', label: 'Adult', subtitle: 'Daily commuter & outdoor fitness' },
  { id: 'elderly', label: 'Elderly', subtitle: 'Cardiopulmonary sensitivity' },
  { id: 'asthma', label: 'Asthma / Respiratory', subtitle: 'Reactive airways' },
  { id: 'worker', label: 'Outdoor Worker', subtitle: 'Prolonged street-level exposure' },
];

interface AdviceBlock {
  outdoorLimit: string;
  maskGuidance: string;
  indoorAction: string;
  watchFor: string;
}

function getPersonaAdvice(persona: PersonaId, category: AqiCategoryName): AdviceBlock {
  const highRisk = persona === 'asthma' || persona === 'elderly' || persona === 'child';

  if (category === 'Good') {
    return {
      outdoorLimit:
        persona === 'worker'
          ? 'Normal full shift outdoors with standard hydration.'
          : 'Unrestricted outdoor play, exercise, and walking.',
      maskGuidance: 'No mask required for air pollution.',
      indoorAction: 'Open windows for natural cross-ventilation.',
      watchFor: 'No pollution-related symptoms expected.',
    };
  }

  if (category === 'Satisfactory') {
    return {
      outdoorLimit:
        persona === 'asthma'
          ? 'Normal outdoor time; keep rescue inhaler handy during brisk exercise.'
          : 'Enjoy normal outdoor routines without restriction.',
      maskGuidance: 'Optional for unusually sensitive individuals near busy roads.',
      indoorAction: 'Ventilate during breezy daytime hours; wipe dust with damp cloth.',
      watchFor: highRisk ? 'Mild throat dryness near dense traffic junctions.' : 'Minimal irritation.',
    };
  }

  if (category === 'Moderate') {
    return {
      outdoorLimit:
        persona === 'child' || persona === 'asthma' || persona === 'elderly'
          ? 'Shorten vigorous outdoor exertion; shift sports to the cleanest forecast window.'
          : persona === 'worker'
            ? 'Take shaded micro-breaks away from idling traffic where possible.'
            : 'Moderate outdoor workouts are fine; avoid running beside arterial roads.',
      maskGuidance:
        highRisk || persona === 'worker'
          ? 'N95/FFP2 recommended in heavy traffic.'
          : 'Consider N95 along congested corridors.',
      indoorAction: 'Keep windows facing busy roads closed during morning/evening peaks.',
      watchFor: 'Occasional coughing, dry throat, or chest tightness during exertion.',
    };
  }

  if (category === 'Poor') {
    return {
      outdoorLimit: highRisk
        ? 'Avoid prolonged outdoor exertion; move play and walks indoors.'
        : persona === 'worker'
          ? 'Rotate strenuous tasks, take frequent indoor breaks, and avoid peak traffic hours.'
          : 'Cut outdoor cardio short; prefer indoor workouts.',
      maskGuidance: 'Wear a snug, valveless N95/FFP2 mask whenever stepping outside.',
      indoorAction:
        'Close exterior windows; run HEPA air purifier or damp-mop floors to trap settled dust.',
      watchFor: 'Wheezing, shortness of breath, eye stinging, or unusual fatigue.',
    };
  }

  return {
    outdoorLimit:
      persona === 'worker'
        ? 'Minimize sustained heavy exertion; enforce indoor rest breaks and clean-air zones.'
        : 'Stay indoors. Postpone all outdoor exercise, school outdoor sports, and non-essential trips.',
    maskGuidance: 'Mandatory well-sealed N95/FFP2 (cloth and surgical masks do not block PM₂.₅).',
    indoorAction:
      'Seal door/window gaps, run HEPA purification continuously, avoid incense/frying smoke indoors.',
    watchFor: 'Persistent cough, chest pain, dizziness, or asthma flare-ups—seek medical care early.',
  };
}

interface HealthShieldSectionProps {
  categoryName: AqiCategoryName;
  categoryColor: string;
  aqi: number | null;
}

export function HealthShieldSection({
  categoryName,
  categoryColor,
  aqi,
}: HealthShieldSectionProps) {
  const [selectedPersona, setSelectedPersona] = useState<PersonaId>('asthma');
  const activePersona = PERSONAS.find((p) => p.id === selectedPersona) ?? PERSONAS[0];
  const advice = getPersonaAdvice(selectedPersona, categoryName);

  return (
    <section id="health-shield" className="py-4">
      <div className="mb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[#059669] dark:text-[#3EF2B5] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Health Shield
          </span>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-ink mt-1">
            Who is breathing this air?
          </h3>
        </div>
        <div className="inline-flex items-center gap-2 text-xs text-muted">
          <span>Active guidance for</span>
          <span
            className="px-2.5 py-0.5 rounded-full font-bold text-[#07131F]"
            style={{ backgroundColor: categoryColor }}
          >
            {categoryName} {aqi !== null ? `(${aqi})` : ''}
          </span>
        </div>
      </div>

      <GlassPanel elevated className="p-5 sm:p-6">
        <div
          className="flex flex-wrap gap-2 pb-5 border-b border-subtle"
          role="tablist"
          aria-label="Health profile selector"
        >
          {PERSONAS.map((persona) => {
            const active = persona.id === selectedPersona;
            return (
              <button
                key={persona.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedPersona(persona.id)}
                className={`relative px-4 py-2.5 rounded-2xl text-left transition-colors border ${
                  active
                    ? 'border-[#059669] text-ink'
                    : 'bg-subcard border-subtle text-muted hover:text-ink'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="persona-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                    className="absolute inset-0 rounded-2xl bg-[#059669]/15 border border-[#059669]"
                  />
                )}
                <div className="font-display font-semibold text-sm relative z-10">{persona.label}</div>
                <div className="text-[11px] text-muted hidden sm:block relative z-10">
                  {persona.subtitle}
                </div>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={selectedPersona}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="pt-5 grid grid-cols-1 md:grid-cols-12 gap-4"
          >
            <div className="md:col-span-7 space-y-4">
              <div className="p-4 rounded-2xl bg-subcard border border-subtle">
                <div className="text-xs uppercase tracking-wider text-[#059669] dark:text-[#3EF2B5] font-semibold">
                  Outdoor Exposure — {activePersona.label}
                </div>
                <p className="text-sm sm:text-base text-ink mt-1.5 leading-relaxed">
                  {advice.outdoorLimit}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-subcard border border-subtle">
                <div className="text-xs uppercase tracking-wider text-[#0284C7] dark:text-[#4CC9F0] font-semibold">
                  Mask &amp; Filtration
                </div>
                <p className="text-sm text-muted mt-1.5 leading-relaxed">{advice.maskGuidance}</p>
              </div>
            </div>

            <div className="md:col-span-5 space-y-4">
              <div className="p-4 rounded-2xl bg-subcard border border-subtle">
                <div className="text-xs uppercase tracking-wider text-muted font-semibold">
                  Indoor Strategy
                </div>
                <p className="text-sm text-muted mt-1.5 leading-relaxed">{advice.indoorAction}</p>
              </div>

              <div className="p-4 rounded-2xl bg-[#E14B32]/10 border border-[#E14B32]/30">
                <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#E14B32] dark:text-[#FF7A66] font-semibold">
                  <HeartPulse className="w-3.5 h-3.5" />
                  <span>Watch For</span>
                </div>
                <p className="text-sm text-ink mt-1.5 leading-relaxed">{advice.watchFor}</p>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </GlassPanel>
    </section>
  );
}
