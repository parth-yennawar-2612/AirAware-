import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarClock, Sparkles, Sun, RotateCcw } from 'lucide-react';
import type { HourlyDataPoint } from '../../lib/api';
import { formatCityTime, getCityLocalHour } from '../../lib/api';
import { GlassPanel } from '../GlassPanel';

interface ForecastSectionProps {
  hourly: HourlyDataPoint[];
  currentIndex: number;
  selectedIndex: number;
  utcOffsetSeconds: number;
  onSelectIndex: (index: number) => void;
}

interface BestWindow {
  startIndex: number;
  endIndex: number;
  avgAqi: number;
  avgPm25: number;
  label: string;
}

export function ForecastSection({
  hourly,
  currentIndex,
  selectedIndex,
  utcOffsetSeconds,
  onSelectIndex,
}: ForecastSectionProps) {
  const forecastSlice = useMemo(() => {
    const end = Math.min(hourly.length - 1, currentIndex + 72);
    return hourly.slice(currentIndex, end + 1).map((pt, offset) => ({
      offset,
      index: currentIndex + offset,
      timeLabel: formatCityTime(pt.epochSec, utcOffsetSeconds, { includeDay: false }),
      fullLabel: formatCityTime(pt.epochSec, utcOffsetSeconds, { includeDay: true }),
      aqi: pt.aqiResult.aqi ?? 0,
      pm25: pt.pm2_5 !== null ? Number(pt.pm2_5.toFixed(1)) : 0,
      wind: pt.windSpeed !== null ? Number(pt.windSpeed.toFixed(1)) : 0,
      category: pt.aqiResult.category?.name ?? 'Unavailable',
      color: pt.aqiResult.category?.color ?? '#0284C7',
    }));
  }, [hourly, currentIndex, utcOffsetSeconds]);

  const bestWindow = useMemo<BestWindow | null>(() => {
    if (forecastSlice.length < 3) return null;
    let best: BestWindow | null = null;
    let bestScore = Infinity;

    for (let i = 0; i <= forecastSlice.length - 3; i++) {
      const h0 = hourly[forecastSlice[i].index];
      const h1 = hourly[forecastSlice[i + 1].index];
      const h2 = hourly[forecastSlice[i + 2].index];
      const localH = getCityLocalHour(h1.epochSec, utcOffsetSeconds);
      const isDaytime = localH >= 6 && localH <= 20;

      const avgAqi = (forecastSlice[i].aqi + forecastSlice[i + 1].aqi + forecastSlice[i + 2].aqi) / 3;
      const avgPm25 =
        (forecastSlice[i].pm25 + forecastSlice[i + 1].pm25 + forecastSlice[i + 2].pm25) / 3;

      const score = avgAqi + (isDaytime ? 0 : 120);
      if (score < bestScore) {
        bestScore = score;
        best = {
          startIndex: forecastSlice[i].index,
          endIndex: forecastSlice[i + 2].index,
          avgAqi: Math.round(avgAqi),
          avgPm25: Number(avgPm25.toFixed(1)),
          label: `${formatCityTime(h0.epochSec, utcOffsetSeconds, {
            includeDay: true,
          })} – ${formatCityTime(h2.epochSec, utcOffsetSeconds, { includeDay: false })}`,
        };
      }
    }
    return best;
  }, [forecastSlice, hourly, utcOffsetSeconds]);

  const relativeOffset = Math.max(
    0,
    Math.min(forecastSlice.length - 1, selectedIndex - currentIndex)
  );
  const activeSlice = forecastSlice[relativeOffset] ?? forecastSlice[0];

  return (
    <section id="forecast" className="py-4">
      <div className="mb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[#059669] dark:text-[#3EF2B5] font-semibold">
            <CalendarClock className="w-3.5 h-3.5" />
            72-Hour Forecast (Modelled · Open-Meteo CAMS)
          </span>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-ink mt-1">
            Scrub the timeline to see the window change
          </h3>
        </div>

        {relativeOffset > 0 && (
          <button
            type="button"
            onClick={() => onSelectIndex(currentIndex)}
            className="inline-flex items-center gap-1.5 self-start md:self-auto px-3.5 py-2 rounded-xl glass-panel border-[#0284C7]/40 text-xs font-medium text-[#0284C7] dark:text-[#4CC9F0]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Back to current hour</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <GlassPanel elevated className="lg:col-span-8 p-5 sm:p-6 flex flex-col justify-between">
          {activeSlice && (
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-4 border-b border-subtle">
              <div>
                <div className="text-xs text-muted">
                  {relativeOffset === 0 ? 'Current Hour (Now)' : `Forecast +${relativeOffset}h`}
                </div>
                <div className="font-display text-lg font-semibold text-ink">
                  {activeSlice.fullLabel}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-xs text-muted">CPCB AQI</div>
                  <div
                    className="font-display text-xl font-bold tabular-nums"
                    style={{ color: activeSlice.color }}
                  >
                    {activeSlice.aqi}{' '}
                    <span className="text-xs font-medium">({activeSlice.category})</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted">PM₂.₅ / Wind</div>
                  <div className="font-display text-sm font-semibold tabular-nums text-ink">
                    {activeSlice.pm25} µg/m³ · {activeSlice.wind} km/h
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="h-56 sm:h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={forecastSlice}
                margin={{ top: 10, right: 24, left: -16, bottom: 0 }}
                onClick={(state) => {
                  const idx = state?.activeTooltipIndex;
                  if (typeof idx === 'number' && forecastSlice[idx]) {
                    onSelectIndex(forecastSlice[idx].index);
                  }
                }}
              >
                <defs>
                  <linearGradient id="forecastAqiGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284C7" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#0284C7" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="timeLabel"
                  stroke="var(--chart-axis)"
                  fontSize={11}
                  minTickGap={42}
                  interval="preserveStartEnd"
                  tickLine={false}
                />
                <YAxis
                  stroke="var(--chart-axis)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-page)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '14px',
                    color: 'var(--text-main)',
                    fontSize: '12px',
                  }}
                  labelFormatter={(_, payload) =>
                    (payload?.[0]?.payload as { fullLabel?: string } | undefined)?.fullLabel ?? ''
                  }
                  formatter={(value, name) => [
                    name === 'aqi' ? `${value} AQI` : `${value} µg/m³`,
                    name === 'aqi' ? 'CPCB AQI' : 'Hourly PM₂.₅',
                  ]}
                />
                {activeSlice && (
                  <ReferenceLine
                    x={activeSlice.timeLabel}
                    stroke="#059669"
                    strokeDasharray="3 3"
                    strokeWidth={2}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="aqi"
                  stroke="#0284C7"
                  strokeWidth={2.5}
                  fill="url(#forecastAqiGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-5 pt-2">
            <div className="flex items-center justify-between text-xs text-muted mb-2">
              <span>Now</span>
              <span>Drag to scrub 72h sky</span>
              <span>+{Math.max(0, forecastSlice.length - 1)}h</span>
            </div>
            <input
              type="range"
              min={0}
              max={Math.max(0, forecastSlice.length - 1)}
              value={relativeOffset}
              onChange={(e) => {
                const target = forecastSlice[Number(e.target.value)];
                if (target) onSelectIndex(target.index);
              }}
              aria-label="Scrub 72-hour forecast timeline"
              className="w-full sky-scrubber"
            />
          </div>
        </GlassPanel>

        <GlassPanel className="lg:col-span-4 p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#059669]/12 border border-[#059669]/35 text-[#059669] dark:text-[#3EF2B5] text-xs font-semibold">
              <Sun className="w-3.5 h-3.5" />
              <span>Best Time to Go Outside</span>
            </div>

            {bestWindow ? (
              <>
                <div className="font-display text-2xl font-bold text-ink leading-snug pt-1">
                  {bestWindow.label}
                </div>
                <p className="text-sm text-muted leading-relaxed">
                  Cleanest 3-hour daytime stretch over the next 72 hours, averaging{' '}
                  <strong className="text-[#059669] dark:text-[#3EF2B5] tabular-nums">
                    AQI {bestWindow.avgAqi}
                  </strong>{' '}
                  and <strong className="text-ink tabular-nums">{bestWindow.avgPm25} µg/m³</strong>{' '}
                  PM₂.₅.
                </p>
              </>
            ) : (
              <p className="text-sm text-muted">
                Insufficient forecast hours to compute an outdoor window.
              </p>
            )}
          </div>

          {bestWindow && (
            <div className="space-y-3 pt-4 border-t border-subtle">
              <button
                type="button"
                onClick={() => onSelectIndex(bestWindow.startIndex + 1)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#059669] text-white font-display font-semibold text-sm hover:brightness-105 transition"
              >
                <Sparkles className="w-4 h-4" />
                <span>Preview this window in the sky</span>
              </button>
              <p className="text-[11px] text-muted">
                Calculated from daytime (06:00–20:00) CPCB AQI projections to avoid late-night
                inversion peaks.
              </p>
            </div>
          )}
        </GlassPanel>
      </div>
    </section>
  );
}
