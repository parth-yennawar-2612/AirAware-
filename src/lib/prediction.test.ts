import { describe, expect, it } from 'vitest';
import { calculateCpcbAqiAtHour, type HourlyPollutants } from './aqi';
import { runPm25Regression } from './prediction';
import type { HourlyDataPoint } from './api';

describe('runPm25Regression (multi-day backtest & yesterday baseline)', () => {
  it('trains on earlier days, backtests on unseen 48h, and compares against same-as-yesterday baseline', () => {
    const baseEpoch = 1733961600;
    const raw: HourlyPollutants[] = Array.from({ length: 144 }, (_, i) => {
      const hour = i % 24;
      const dayShift = Math.floor(i / 24) * 5;
      const pm25 = 45 + dayShift + 18 * Math.cos((2 * Math.PI * hour) / 24);
      return {
        pm2_5: pm25,
        pm10: pm25 * 1.6,
        no2: 35,
        so2: 12,
        o3: 45,
        coUgM3: 700,
      };
    });

    const hourly: HourlyDataPoint[] = raw.map((r, i) => ({
      ...r,
      epochSec: baseEpoch + i * 3600,
      temperature: 22 + 5 * Math.sin((2 * Math.PI * (i % 24)) / 24),
      humidity: 60,
      windSpeed: 8 + 3 * Math.sin((2 * Math.PI * (i % 24)) / 24),
      windDirection: 270,
      aqiResult: calculateCpcbAqiAtHour(raw, i),
    }));

    const report = runPm25Regression(hourly, 119, 19800);
    expect(report.trainingSamples).toBeGreaterThanOrEqual(60);
    expect(report.backtestSamples).toBe(48);
    expect(report.mae).not.toBeNull();
    expect(report.yesterdayBaselineMae).not.toBeNull();
    expect(report.beatsYesterday).toBe(true);
    expect(report.points.some((p) => p.phase === 'forecast')).toBe(true);
  });
});
