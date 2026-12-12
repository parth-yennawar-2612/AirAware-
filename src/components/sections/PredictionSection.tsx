import { useMemo } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BrainCircuit, CheckCircle2, Scale } from 'lucide-react';
import type { HourlyDataPoint } from '../../lib/api';
import { runPm25Regression } from '../../lib/prediction';
import { GlassPanel } from '../GlassPanel';
import { TermExplainer } from '../TermExplainer';

interface PredictionSectionProps {
  hourly: HourlyDataPoint[];
  currentIndex: number;
  utcOffsetSeconds: number;
}

export function PredictionSection({
  hourly,
  currentIndex,
  utcOffsetSeconds,
}: PredictionSectionProps) {
  const report = useMemo(
    () => runPm25Regression(hourly, currentIndex, utcOffsetSeconds),
    [hourly, currentIndex, utcOffsetSeconds]
  );

  const boundaryLabel = useMemo(() => {
    const firstForecast = report.points.find((p) => p.phase === 'forecast');
    return firstForecast?.label;
  }, [report.points]);

  return (
    <section id="prediction" className="py-4 space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[#0284C7] dark:text-[#4CC9F0] font-semibold">
            <BrainCircuit className="w-3.5 h-3.5" />
            48h Unseen Backtest &amp; Prediction
          </span>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-ink mt-1">
            Does our model beat “Same as Yesterday”?
          </h3>
        </div>
        <div className="text-xs text-muted">
          <TermExplainer
            term="Backtest"
            explanation="We hide the last 48 hours from our regression model during training, then check how close its predictions came to Open-Meteo's recent values—and compare against simply guessing yesterday's number."
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <GlassPanel elevated className="lg:col-span-8 p-4 sm:p-5">
          {report.points.length > 0 ? (
            <div className="h-72 sm:h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={report.points}
                  margin={{ top: 12, right: 20, left: -14, bottom: 0 }}
                >
                  <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="label"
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
                    unit=" µg"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-page)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: '14px',
                      color: 'var(--text-main)',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  {boundaryLabel && (
                    <ReferenceLine
                      x={boundaryLabel}
                      stroke="var(--chart-axis)"
                      strokeDasharray="4 4"
                      label={{
                        value: 'Forecast →',
                        fill: 'var(--text-main)',
                        fontSize: 11,
                        position: 'insideTopRight',
                      }}
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey="camsHistoricalPm25"
                    name="Modelled History (CAMS)"
                    stroke="#059669"
                    strokeWidth={2.5}
                    dot={false}
                    connectNulls={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="yesterdayBaselinePm25"
                    name="Same as Yesterday (t-24h)"
                    stroke="#64748B"
                    strokeWidth={1.7}
                    strokeDasharray="2 3"
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="camsForecastPm25"
                    name="Open-Meteo CAMS Forecast"
                    stroke="#D97706"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="modelPm25"
                    name="Predicted (Ridge Model)"
                    stroke="#0284C7"
                    strokeWidth={2.5}
                    strokeDasharray="5 4"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-muted">
              {report.note}
            </div>
          )}
        </GlassPanel>

        <GlassPanel className="lg:col-span-4 p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted font-semibold">
              <Scale className="w-4 h-4 text-[#E14B32] dark:text-[#FF7A66]" />
              <span>Unseen {report.backtestSamples}h Error Check</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-2xl bg-subcard border border-[#0284C7]/35">
                <div className="text-[11px] text-[#0284C7] dark:text-[#4CC9F0] font-medium">
                  Our Ridge Model MAE
                </div>
                <div className="font-display text-2xl font-bold tabular-nums text-ink mt-0.5">
                  {report.mae !== null ? `${report.mae}` : '—'}{' '}
                  <span className="text-xs font-normal text-muted">µg/m³</span>
                </div>
                <div className="text-[10px] text-muted mt-0.5">
                  RMSE: {report.rmse ?? '—'} · R²: {report.r2 ?? '—'}
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-subcard border border-subtle">
                <div className="text-[11px] text-muted font-medium">Same as Yesterday MAE</div>
                <div className="font-display text-2xl font-bold tabular-nums text-ink mt-0.5">
                  {report.yesterdayBaselineMae !== null ? `${report.yesterdayBaselineMae}` : '—'}{' '}
                  <span className="text-xs font-normal text-muted">µg/m³</span>
                </div>
                <div className="text-[10px] text-muted mt-0.5">
                  RMSE: {report.yesterdayBaselineRmse ?? '—'}
                </div>
              </div>
            </div>

            {report.beatsYesterday !== null &&
              report.mae !== null &&
              report.yesterdayBaselineMae !== null && (
                <div
                  className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-2 ${
                    report.beatsYesterday
                      ? 'bg-[#059669]/12 border-[#059669]/35 text-[#059669] dark:text-[#3EF2B5]'
                      : 'bg-[#E14B32]/12 border-[#E14B32]/35 text-[#E14B32] dark:text-[#FF7A66]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {report.beatsYesterday
                      ? `Beats "Same as Yesterday" by ${(
                          report.yesterdayBaselineMae - report.mae
                        ).toFixed(1)} µg/m³ average error.`
                      : `"Same as Yesterday" was closer by ${(
                          report.mae - report.yesterdayBaselineMae
                        ).toFixed(1)} µg/m³ during this sudden shift.`}
                  </span>
                </div>
              )}

            {report.featureWeights.length > 0 && (
              <div>
                <div className="text-[11px] uppercase tracking-wider text-muted font-semibold mb-1.5">
                  Learned Drivers ({report.trainingSamples} train hrs)
                </div>
                <div className="space-y-1">
                  {report.featureWeights.slice(0, 4).map((fw) => (
                    <div key={fw.name} className="flex items-center justify-between text-xs">
                      <span className="text-ink/85">{fw.name}</span>
                      <span
                        className={`font-display font-semibold tabular-nums ${
                          fw.weight >= 0
                            ? 'text-[#E14B32] dark:text-[#FF7A66]'
                            : 'text-[#059669] dark:text-[#3EF2B5]'
                        }`}
                      >
                        {fw.weight >= 0 ? `+${fw.weight}` : fw.weight}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <p className="text-[11px] text-muted leading-relaxed pt-2 border-t border-subtle">
            {report.note}
          </p>
        </GlassPanel>
      </div>
    </section>
  );
}
