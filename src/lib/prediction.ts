import type { HourlyDataPoint } from './api';
import { getCityLocalHour } from './api';

export interface PredictionSeriesPoint {
  epochSec: number;
  label: string;
  phase: 'backtest' | 'forecast';
  /** Open-Meteo CAMS gridded historical estimate (available in backtest window) */
  camsHistoricalPm25: number | null;
  /** Open-Meteo CAMS forecast (available in forecast window + handoff) */
  camsForecastPm25: number | null;
  /** Simple "Same as Yesterday" (t - 24h) baseline */
  yesterdayBaselinePm25: number | null;
  /** Our in-browser Ridge Regression PM2.5 prediction */
  modelPm25: number | null;
}

export interface PredictionReport {
  points: PredictionSeriesPoint[];
  mae: number | null;
  rmse: number | null;
  r2: number | null;
  yesterdayBaselineMae: number | null;
  yesterdayBaselineRmse: number | null;
  beatsYesterday: boolean | null;
  trainingSamples: number;
  backtestSamples: number;
  featureWeights: Array<{ name: string; weight: number }>;
  note: string;
}

interface SampleRow {
  features: number[];
  target: number;
}

const FEATURE_NAMES = [
  'PM2.5 (t-1h)',
  'PM2.5 (t-3h)',
  'Wind Speed',
  'Humidity',
  'Temperature',
  'Diurnal sin(h)',
  'Diurnal cos(h)',
];

function extractFeatures(
  pm25Lag1: number,
  pm25Lag3: number,
  wind: number,
  humidity: number,
  temp: number,
  localHour: number
): number[] {
  const angle = (2 * Math.PI * localHour) / 24;
  return [pm25Lag1, pm25Lag3, wind, humidity, temp, Math.sin(angle), Math.cos(angle)];
}

function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > maxAbs) {
        maxAbs = Math.abs(M[r][col]);
        pivotRow = r;
      }
    }

    if (maxAbs < 1e-10) return null;

    if (pivotRow !== col) {
      [M[col], M[pivotRow]] = [M[pivotRow], M[col]];
    }

    const pivot = M[col][col];
    for (let j = col; j <= n; j++) {
      M[col][j] /= pivot;
    }

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let j = col; j <= n; j++) {
        M[r][j] -= factor * M[col][j];
      }
    }
  }

  return M.map((row) => row[n]);
}

function fitRidgeRegression(rows: SampleRow[], lambda = 2.0) {
  const numFeatures = rows[0].features.length;
  const means = new Array<number>(numFeatures).fill(0);
  const stds = new Array<number>(numFeatures).fill(0);
  let yMean = 0;

  for (const r of rows) {
    yMean += r.target;
    for (let j = 0; j < numFeatures; j++) {
      means[j] += r.features[j];
    }
  }
  yMean /= rows.length;
  for (let j = 0; j < numFeatures; j++) {
    means[j] /= rows.length;
  }

  for (const r of rows) {
    for (let j = 0; j < numFeatures; j++) {
      const d = r.features[j] - means[j];
      stds[j] += d * d;
    }
  }
  for (let j = 0; j < numFeatures; j++) {
    const variance = stds[j] / rows.length;
    stds[j] = variance > 1e-8 ? Math.sqrt(variance) : 1;
  }

  const dim = numFeatures + 1;
  const XtX = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
  const Xty = new Array<number>(dim).fill(0);

  for (const r of rows) {
    const x = [1, ...r.features.map((v, j) => (v - means[j]) / stds[j])];
    for (let i = 0; i < dim; i++) {
      Xty[i] += x[i] * r.target;
      for (let j = 0; j < dim; j++) {
        XtX[i][j] += x[i] * x[j];
      }
    }
  }

  for (let i = 1; i < dim; i++) {
    XtX[i][i] += lambda;
  }

  const weights = solveLinearSystem(XtX, Xty);
  if (!weights) {
    return {
      predict: () => yMean,
      normalizedWeights: new Array<number>(numFeatures).fill(0),
    };
  }

  return {
    predict: (rawFeatures: number[]) => {
      let y = weights[0];
      for (let j = 0; j < numFeatures; j++) {
        y += weights[j + 1] * ((rawFeatures[j] - means[j]) / stds[j]);
      }
      return Math.max(0, y);
    },
    normalizedWeights: weights.slice(1),
  };
}

/**
 * Train an in-browser Ridge Regression model on earlier historical hours (days -5..-3),
 * backtest out-of-sample across the unseen recent 48 hours (2 full days),
 * compare directly against a "Same as Yesterday" (t - 24h) baseline,
 * and project 24 hours ahead alongside Open-Meteo's CAMS forecast.
 */
export function runPm25Regression(
  hourly: HourlyDataPoint[],
  currentIndex: number,
  utcOffsetSeconds: number
): PredictionReport {
  // Prefer a 48h (2-day) unseen backtest window if enough history is available; fallback to 24h
  const desiredBacktestHours = currentIndex >= 72 ? 48 : 24;
  const backtestStart = Math.max(4, currentIndex - desiredBacktestHours + 1);
  const trainRows: SampleRow[] = [];

  for (let i = 3; i < backtestStart; i++) {
    const target = hourly[i].pm2_5;
    const lag1 = hourly[i - 1].pm2_5;
    const lag3 = hourly[i - 3].pm2_5;
    const wind = hourly[i].windSpeed;
    const hum = hourly[i].humidity;
    const temp = hourly[i].temperature;

    if (
      target !== null &&
      lag1 !== null &&
      lag3 !== null &&
      wind !== null &&
      hum !== null &&
      temp !== null
    ) {
      trainRows.push({
        features: extractFeatures(
          lag1,
          lag3,
          wind,
          hum,
          temp,
          getCityLocalHour(hourly[i].epochSec, utcOffsetSeconds)
        ),
        target,
      });
    }
  }

  if (trainRows.length < 12) {
    return {
      points: [],
      mae: null,
      rmse: null,
      r2: null,
      yesterdayBaselineMae: null,
      yesterdayBaselineRmse: null,
      beatsYesterday: null,
      trainingSamples: trainRows.length,
      backtestSamples: 0,
      featureWeights: [],
      note: 'Not enough past hourly observations (need at least 12 complete hours) to train and backtest the model.',
    };
  }

  const model = fitRidgeRegression(trainRows, 2.0);
  const points: PredictionSeriesPoint[] = [];

  const actuals: number[] = [];
  const preds: number[] = [];
  const yestActuals: number[] = [];
  const yestPreds: number[] = [];

  for (let i = backtestStart; i <= currentIndex; i++) {
    const observedCams = hourly[i].pm2_5;
    const lag1 = hourly[i - 1]?.pm2_5;
    const lag3 = hourly[i - 3]?.pm2_5;
    const yesterdayVal = i >= 24 ? hourly[i - 24]?.pm2_5 ?? null : null;
    const wind = hourly[i].windSpeed;
    const hum = hourly[i].humidity;
    const temp = hourly[i].temperature;

    let modelPred: number | null = null;
    if (lag1 != null && lag3 != null && wind != null && hum != null && temp != null) {
      modelPred = Number(
        model
          .predict(
            extractFeatures(
              lag1,
              lag3,
              wind,
              hum,
              temp,
              getCityLocalHour(hourly[i].epochSec, utcOffsetSeconds)
            )
          )
          .toFixed(1)
      );
    }

    if (observedCams !== null && modelPred !== null) {
      actuals.push(observedCams);
      preds.push(modelPred);
      if (yesterdayVal !== null) {
        yestActuals.push(observedCams);
        yestPreds.push(yesterdayVal);
      }
    }

    const hr = getCityLocalHour(hourly[i].epochSec, utcOffsetSeconds);
    const isHandoff = i === currentIndex;
    points.push({
      epochSec: hourly[i].epochSec,
      label: `${hr.toString().padStart(2, '0')}:00`,
      phase: 'backtest',
      camsHistoricalPm25: observedCams !== null ? Number(observedCams.toFixed(1)) : null,
      camsForecastPm25: isHandoff && observedCams !== null ? Number(observedCams.toFixed(1)) : null,
      yesterdayBaselinePm25: yesterdayVal !== null ? Number(yesterdayVal.toFixed(1)) : null,
      modelPm25: modelPred,
    });
  }

  const forecastEnd = Math.min(hourly.length - 1, currentIndex + 24);
  const recursiveBuffer = hourly.slice(0, currentIndex + 1).map((h) => h.pm2_5 ?? 0);

  for (let i = currentIndex + 1; i <= forecastEnd; i++) {
    const lag1 = recursiveBuffer[i - 1] ?? hourly[currentIndex].pm2_5 ?? 0;
    const lag3 = recursiveBuffer[i - 3] ?? lag1;
    const wind = hourly[i].windSpeed ?? hourly[currentIndex].windSpeed ?? 5;
    const hum = hourly[i].humidity ?? hourly[currentIndex].humidity ?? 50;
    const temp = hourly[i].temperature ?? hourly[currentIndex].temperature ?? 25;
    const yesterdayVal = i >= 24 ? hourly[i - 24]?.pm2_5 ?? null : null;

    const pred = Number(
      model
        .predict(
          extractFeatures(
            lag1,
            lag3,
            wind,
            hum,
            temp,
            getCityLocalHour(hourly[i].epochSec, utcOffsetSeconds)
          )
        )
        .toFixed(1)
    );
    recursiveBuffer[i] = pred;

    const apiVal = hourly[i].pm2_5;
    points.push({
      epochSec: hourly[i].epochSec,
      label: `+${i - currentIndex}h`,
      phase: 'forecast',
      camsHistoricalPm25: null,
      camsForecastPm25: apiVal !== null ? Number(apiVal.toFixed(1)) : null,
      yesterdayBaselinePm25: yesterdayVal !== null ? Number(yesterdayVal.toFixed(1)) : null,
      modelPm25: pred,
    });
  }

  let mae: number | null = null;
  let rmse: number | null = null;
  let r2: number | null = null;

  if (actuals.length > 0) {
    const absErr = actuals.reduce((acc, y, idx) => acc + Math.abs(y - preds[idx]), 0);
    const sqErr = actuals.reduce((acc, y, idx) => acc + (y - preds[idx]) ** 2, 0);
    mae = Number((absErr / actuals.length).toFixed(1));
    rmse = Number(Math.sqrt(sqErr / actuals.length).toFixed(1));

    const meanActual = actuals.reduce((a, b) => a + b, 0) / actuals.length;
    const ssTot = actuals.reduce((acc, y) => acc + (y - meanActual) ** 2, 0);
    r2 = ssTot > 1e-6 ? Number((1 - sqErr / ssTot).toFixed(2)) : null;
  }

  let yesterdayBaselineMae: number | null = null;
  let yesterdayBaselineRmse: number | null = null;
  if (yestActuals.length > 0) {
    const absY = yestActuals.reduce((acc, y, idx) => acc + Math.abs(y - yestPreds[idx]), 0);
    const sqY = yestActuals.reduce((acc, y, idx) => acc + (y - yestPreds[idx]) ** 2, 0);
    yesterdayBaselineMae = Number((absY / yestActuals.length).toFixed(1));
    yesterdayBaselineRmse = Number(Math.sqrt(sqY / yestActuals.length).toFixed(1));
  }

  const beatsYesterday =
    mae !== null && yesterdayBaselineMae !== null ? mae < yesterdayBaselineMae : null;

  const featureWeights = FEATURE_NAMES.map((name, idx) => ({
    name,
    weight: Number(model.normalizedWeights[idx].toFixed(2)),
  })).sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));

  return {
    points,
    mae,
    rmse,
    r2,
    yesterdayBaselineMae,
    yesterdayBaselineRmse,
    beatsYesterday,
    trainingSamples: trainRows.length,
    backtestSamples: actuals.length,
    featureWeights,
    note: `Trained in-browser on ${trainRows.length} earlier hours and tested out-of-sample on ${actuals.length} unseen recent hours against a naive "Same as Yesterday" (24h-ago) baseline. Open-Meteo past hours are gridded CAMS model estimates, not ground sensor measurements.`,
  };
}
