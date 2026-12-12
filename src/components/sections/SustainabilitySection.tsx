import { Building2, CloudSun, HeartPulse } from 'lucide-react';
import { motion } from 'framer-motion';

const SDG_ITEMS = [
  {
    code: 'SDG 3',
    title: 'Good Health & Well-Being',
    color: '#2DD4A0',
    icon: HeartPulse,
    impact:
      'Turns raw pollutant chemistry into a 5-second outdoor verdict, Activity Planner, and vulnerable-group Health Shield.',
    action:
      'Use the Breath Meter & Activity Planner to move runs, walks, and school commutes into cleaner daylight windows.',
  },
  {
    code: 'SDG 11',
    title: 'Sustainable Cities & Communities',
    color: '#4CC9F0',
    icon: Building2,
    impact:
      'Compares major Indian cities side by side, separates road/construction dust from combustion smoke, and surfaces CPCB station gaps.',
    action:
      'Share Today’s Air cards with housing societies or city wards to flag uncovered construction dust and open waste burning.',
  },
  {
    code: 'SDG 13',
    title: 'Climate Action',
    color: '#EA580C',
    icon: CloudSun,
    impact:
      'Connects daily fossil-fuel choices (idling traffic, diesel backup, biomass burning) with black carbon and warming aerosols.',
    action:
      'Switch short errands to metro/bus/walking, turn off idling engines at signals, and compost dry leaves instead of burning.',
  },
];

export function SustainabilitySection() {
  return (
    <section aria-label="UN Sustainability Impact" className="glass-panel rounded-3xl p-5 sm:p-7 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <span className="text-xs uppercase tracking-[0.18em] text-[#059669] dark:text-[#3EF2B5] font-semibold">
            Sustainability Impact
          </span>
          <h2 className="font-display text-xl sm:text-2xl font-bold mt-1">
            Supporting UN Sustainable Development Goals
          </h2>
        </div>
        <p className="text-xs text-muted max-w-md">
          Cleaner local air and lower greenhouse emissions start with visible, everyday decisions.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {SDG_ITEMS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.article
              key={item.code}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.35, delay: idx * 0.08 }}
              className="rounded-2xl bg-subcard border border-subtle p-4 sm:p-5 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-bold text-[#07131F]"
                    style={{ backgroundColor: item.color }}
                  >
                    {item.code}
                  </span>
                  <Icon className="w-4 h-4 opacity-75" />
                </div>
                <h3 className="font-display font-bold text-base">{item.title}</h3>
                <p className="text-xs text-muted leading-relaxed">{item.impact}</p>
              </div>
              <div className="pt-2.5 border-t border-subtle text-xs leading-relaxed">
                <strong className="text-[#059669] dark:text-[#3EF2B5]">Practical action:</strong>{' '}
                {item.action}
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
