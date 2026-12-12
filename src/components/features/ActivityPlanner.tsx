import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bike, Footprints, GraduationCap, Sparkles } from 'lucide-react';
import type { HourlyDataPoint } from '../../lib/api';
import { formatCityTime, getCityLocalHour } from '../../lib/api';
import { getAqiCategory } from '../../lib/aqi';

type ActivityId = 'walking' | 'cycling' | 'school';

interface ActivityOption {
  id: ActivityId;
  label: string;
  breatheNote: string;
  icon: typeof Footprints;
}

const ACTIVITIES: ActivityOption[] = [
  {
    id: 'walking',
    label: 'Walking',
    breatheNote: 'Light breathing · looks for cleanest 06:00–21:00 stretch',
    icon: Footprints,
  },
  {
    id: 'cycling',
    label: 'Cycling',
    breatheNote: 'Deep breathing · penalizes high PM₂.₅ & afternoon ozone',
    icon: Bike,
  },
  {
    id: 'school',
    label: 'School Run',
    breatheNote: 'Checks morning (06–09) & pickup (13–16) hours for kids',
    icon: GraduationCap,
  },
];

interface ActivityPlannerProps {
  hourly: HourlyDataPoint[];
  currentIndex: number;
  utcOffsetSeconds: number;
  onJumpToIndex: (index: number) => void;
}

export function ActivityPlanner({
  hourly,
  currentIndex,
  utcOffsetSeconds,
  onJumpToIndex,
}: ActivityPlannerProps) {
  const [activity, setActivity] = useState<ActivityId>('walking');

  const recommendation = useMemo(() => {
    const end = Math.min(hourly.length - 1, currentIndex + 72);
    const slice = hourly.slice(currentIndex, end + 1);
    if (slice.length < 2) return null;

    let bestIdx = 0;
    let bestScore = Infinity;
    let bestAqi = 0;
    let bestPm25 = 0;

    for (let i = 0; i < slice.length - 1; i++) {
      const h0 = slice[i];
      const h1 = slice[i + 1];
      const localHour = getCityLocalHour(h0.epochSec, utcOffsetSeconds);
      const aqi0 = h0.aqiResult.aqi ?? 200;
      const aqi1 = h1.aqiResult.aqi ?? 200;
      const avgAqi = (aqi0 + aqi1) / 2;
      const pm25Avg = ((h0.pm2_5 ?? 40) + (h1.pm2_5 ?? 40)) / 2;
      const o3Avg = ((h0.o3 ?? 40) + (h1.o3 ?? 40)) / 2;

      let timePenalty = 0;
      if (activity === 'walking') {
        if (localHour < 6 || localHour > 21) timePenalty = 250;
      } else if (activity === 'cycling') {
        if (localHour < 6 || localHour > 20) timePenalty = 300;
        timePenalty += o3Avg * 0.25 + pm25Avg * 0.4;
      } else {
        const isMorningRun = localHour >= 6 && localHour <= 9;
        const isAfternoonPickup = localHour >= 13 && localHour <= 16;
        if (!isMorningRun && !isAfternoonPickup) timePenalty = 400;
      }

      const score = avgAqi + timePenalty;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
        bestAqi = Math.round(avgAqi);
        bestPm25 = Number(pm25Avg.toFixed(1));
      }
    }

    const startPt = slice[bestIdx];
    const endPt = slice[bestIdx + 1];
    const cat = getAqiCategory(bestAqi);

    let verdict = '';
    if (bestAqi <= 100) {
      verdict = 'Great window — go ahead without a mask.';
    } else if (bestAqi <= 200) {
      verdict =
        activity === 'cycling'
          ? 'Moderate air — keep pace steady away from busy highways.'
          : 'Okay for short trips — kids & asthma patients avoid heavy sprinting.';
    } else if (bestAqi <= 300) {
      verdict =
        activity === 'cycling'
          ? 'Poor air — swap outdoor cycling for an indoor workout today.'
          : 'Wear an N95 mask and shorten outdoor time.';
    } else {
      verdict = 'Hazardous air — avoid outdoor exertion and use an N95 if travel is unavoidable.';
    }

    return {
      targetIndex: currentIndex + bestIdx,
      windowLabel: `${formatCityTime(startPt.epochSec, utcOffsetSeconds, {
        includeDay: true,
      })} – ${formatCityTime(endPt.epochSec, utcOffsetSeconds, { includeDay: false })}`,
      bestAqi,
      bestPm25,
      cat,
      verdict,
    };
  }, [activity, hourly, currentIndex, utcOffsetSeconds]);

  return (
    <div className="rounded-3xl bg-subcard border border-subtle p-5 sm:p-6 space-y-4">
      <div>
        <h3 className="font-display text-lg font-bold text-ink">Activity Planner</h3>
        <p className="text-xs text-muted">
          Pick an activity to find the safest 2-hour window in the next 72 hours.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Choose outdoor activity">
        {ACTIVITIES.map((act) => {
          const Icon = act.icon;
          const active = act.id === activity;
          return (
            <button
              key={act.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActivity(act.id)}
              className={`relative inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-semibold border transition-colors ${
                active
                  ? 'text-white border-[#059669]'
                  : 'bg-surface border-subtle text-muted hover:text-ink'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="activity-pill"
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  className="absolute inset-0 rounded-2xl bg-[#059669] -z-0"
                />
              )}
              <Icon className="w-4 h-4 relative z-10" />
              <span className="relative z-10">{act.label}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {recommendation && (
          <motion.div
            key={activity}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="rounded-2xl glass-panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#059669] dark:text-[#3EF2B5]">
                  Best Window
                </span>
                <span
                  className="px-2 py-0.5 rounded-full text-[11px] font-bold"
                  style={{
                    backgroundColor: recommendation.cat.color,
                    color: recommendation.cat.textColor,
                  }}
                >
                  AQI {recommendation.bestAqi} · {recommendation.cat.name}
                </span>
              </div>
              <div className="font-display text-lg font-bold text-ink">
                {recommendation.windowLabel}
              </div>
              <p className="text-xs sm:text-sm text-muted">{recommendation.verdict}</p>
              <div className="text-[11px] text-muted">
                Expected PM₂.₅: {recommendation.bestPm25} µg/m³ ·{' '}
                {ACTIVITIES.find((a) => a.id === activity)?.breatheNote}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onJumpToIndex(recommendation.targetIndex)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0284C7]/12 border border-[#0284C7]/40 text-xs font-semibold text-[#0284C7] dark:text-[#4CC9F0] hover:bg-[#0284C7]/20 transition-colors shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Preview in Window</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
