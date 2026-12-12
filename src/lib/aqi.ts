export type PollutantId = 'pm2_5' | 'pm10' | 'no2' | 'so2' | 'o3' | 'co';

export type AqiCategoryName =
  | 'Good'
  | 'Satisfactory'
  | 'Moderate'
  | 'Poor'
  | 'Very Poor'
  | 'Severe';

export interface AqiCategoryMeta {
  name: AqiCategoryName;
  range: [number, number];
  color: string;
  textColor: string;
  headline: string;
  goOutsideVerdict: string;
  healthMeaning: string;
}

export interface Breakpoint {
  /** Exclusive lower bound for bands after the first (inclusive 0 for first band) */
  cLow: number;
  /** Inclusive upper concentration bound */
  cHigh: number;
  iLow: number;
  iHigh: number;
}

export interface PollutantDefinition {
  id: PollutantId;
  label: string;
  plainName: string;
  chemicalFormula: string;
  unit: string;
  averagingHours: 24 | 8;
  minValidSamples: number;
  breakpoints: Breakpoint[];
  sources: string[];
  healthEffects: string;
}

export const AQI_CATEGORIES: AqiCategoryMeta[] = [
  {
    name: 'Good',
    range: [0, 50],
    color: '#2DD4A0',
    textColor: '#07131F',
    headline: 'Clean, crisp air',
    goOutsideVerdict: 'Yes — great air for walking, cycling, and kids outside.',
    healthMeaning: 'Minimal health impact. Enjoy outdoor exercise and open windows.',
  },
  {
    name: 'Satisfactory',
    range: [51, 100],
    color: '#A3E635',
    textColor: '#07131F',
    headline: 'Mostly clean air',
    goOutsideVerdict: 'Yes — safe for most people; sensitive lungs take it easy.',
    healthMeaning: 'Acceptable air; very sensitive people may feel mild throat irritation.',
  },
  {
    name: 'Moderate',
    range: [101, 200],
    color: '#FACC15',
    textColor: '#07131F',
    headline: 'Hazy air — pace yourself',
    goOutsideVerdict: 'Okay for short trips — kids, elderly, and asthma should shorten hard exercise.',
    healthMeaning: 'May cause breathing discomfort to asthma patients, children, and older adults.',
  },
  {
    name: 'Poor',
    range: [201, 300],
    color: '#FB923C',
    textColor: '#07131F',
    headline: 'Unhealthy air outside',
    goOutsideVerdict: 'Limit outdoor time — wear an N95 mask on busy roads.',
    healthMeaning: 'Prolonged outdoor exposure causes breathing discomfort to most people.',
  },
  {
    name: 'Very Poor',
    range: [301, 400],
    color: '#F43F5E',
    textColor: '#EAF6F6',
    headline: 'Harmful smog levels',
    goOutsideVerdict: 'Avoid outdoor exercise — wear a snug N95 mask if you must go out.',
    healthMeaning: 'Respiratory illness risk on prolonged exposure. Prefer filtered indoor air.',
  },
  {
    name: 'Severe',
    range: [401, 500],
    color: '#9F1239',
    textColor: '#EAF6F6',
    headline: 'Air emergency — stay inside',
    goOutsideVerdict: 'No — stay indoors with windows shut and air cleaned.',
    healthMeaning: 'Affects healthy people and seriously impacts anyone with lung or heart disease.',
  },
];

/**
 * Official Central Pollution Control Board (CPCB) National AQI breakpoints.
 * - 24-hour average (µg/m³): PM2.5, PM10, NO2, SO2
 * - 8-hour average: O3 (µg/m³), CO (mg/m³ — converted from Open-Meteo µg/m³ via coUgToMg)
 *
 * Strictly adheres to CPCB category thresholds:
 * Band 0: [0, BP_0] -> 0..50
 * Band 1: (BP_0, BP_1] -> 51..100
 * Band 2: (BP_1, BP_2] -> 101..200
 * Band 3: (BP_2, BP_3] -> 201..300
 * Band 4: (BP_3, BP_4] -> 301..400
 * Band 5: > BP_4 -> 401..500 (capped at 500 on the CPCB index scale)
 */
export const CPCB_POLLUTANTS: Record<PollutantId, PollutantDefinition> = {
  pm2_5: {
    id: 'pm2_5',
    label: 'Fine Particulate Matter',
    plainName: 'Tiny smoke & soot dust',
    chemicalFormula: 'PM₂.₅',
    unit: 'µg/m³',
    averagingHours: 24,
    minValidSamples: 16,
    breakpoints: [
      { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
      { cLow: 30, cHigh: 60, iLow: 51, iHigh: 100 },
      { cLow: 60, cHigh: 90, iLow: 101, iHigh: 200 },
      { cLow: 90, cHigh: 120, iLow: 201, iHigh: 300 },
      { cLow: 120, cHigh: 250, iLow: 301, iHigh: 400 },
      { cLow: 250, cHigh: 380, iLow: 401, iHigh: 500 },
    ],
    sources: [
      'Vehicle exhaust & diesel soot',
      'Crop stubble & biomass burning',
      'Secondary particles from power & industry',
      'Firecrackers & winter heating smoke',
    ],
    healthEffects:
      'Tiny particles (< 2.5 µm) slip deep into lungs and bloodstream, raising asthma and heart risk.',
  },
  pm10: {
    id: 'pm10',
    label: 'Coarse Particulate Matter',
    plainName: 'Coarse road & soil dust',
    chemicalFormula: 'PM₁₀',
    unit: 'µg/m³',
    averagingHours: 24,
    minValidSamples: 16,
    breakpoints: [
      { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
      { cLow: 50, cHigh: 100, iLow: 51, iHigh: 100 },
      { cLow: 100, cHigh: 250, iLow: 101, iHigh: 200 },
      { cLow: 250, cHigh: 350, iLow: 201, iHigh: 300 },
      { cLow: 350, cHigh: 430, iLow: 301, iHigh: 400 },
      { cLow: 430, cHigh: 510, iLow: 401, iHigh: 500 },
    ],
    sources: [
      'Road dust kicked up by traffic',
      'Construction & demolition sites',
      'Dry soil & regional dust storms',
      'Stone crushing & industrial dust',
    ],
    healthEffects:
      'Inhalable dust irritates eyes, nose, and throat and triggers bronchitis flare-ups.',
  },
  no2: {
    id: 'no2',
    label: 'Nitrogen Dioxide',
    plainName: 'Traffic exhaust gas',
    chemicalFormula: 'NO₂',
    unit: 'µg/m³',
    averagingHours: 24,
    minValidSamples: 16,
    breakpoints: [
      { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
      { cLow: 40, cHigh: 80, iLow: 51, iHigh: 100 },
      { cLow: 80, cHigh: 180, iLow: 101, iHigh: 200 },
      { cLow: 180, cHigh: 280, iLow: 201, iHigh: 300 },
      { cLow: 280, cHigh: 400, iLow: 301, iHigh: 400 },
      { cLow: 400, cHigh: 520, iLow: 401, iHigh: 500 },
    ],
    sources: [
      'Cars, buses & diesel trucks',
      'Thermal power plants & boilers',
      'Unvented gas cooking stoves',
    ],
    healthEffects:
      'Inflames airways, weakens defense against lung infections, and fuels afternoon ozone.',
  },
  so2: {
    id: 'so2',
    label: 'Sulphur Dioxide',
    plainName: 'Coal & fuel sulfur gas',
    chemicalFormula: 'SO₂',
    unit: 'µg/m³',
    averagingHours: 24,
    minValidSamples: 16,
    breakpoints: [
      { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
      { cLow: 40, cHigh: 80, iLow: 51, iHigh: 100 },
      { cLow: 80, cHigh: 380, iLow: 101, iHigh: 200 },
      { cLow: 380, cHigh: 800, iLow: 201, iHigh: 300 },
      { cLow: 800, cHigh: 1600, iLow: 301, iHigh: 400 },
      { cLow: 1600, cHigh: 2400, iLow: 401, iHigh: 500 },
    ],
    sources: [
      'Coal power stations & brick kilns',
      'Heavy fuel oil ships & refineries',
      'Metal smelting & industrial furnaces',
    ],
    healthEffects:
      'Tightens airways rapidly during exercise and turns into fine sulphate particles.',
  },
  o3: {
    id: 'o3',
    label: 'Ground-Level Ozone',
    plainName: 'Sun-baked smog gas',
    chemicalFormula: 'O₃',
    unit: 'µg/m³',
    averagingHours: 8,
    minValidSamples: 6,
    breakpoints: [
      { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
      { cLow: 50, cHigh: 100, iLow: 51, iHigh: 100 },
      { cLow: 100, cHigh: 168, iLow: 101, iHigh: 200 },
      { cLow: 168, cHigh: 208, iLow: 201, iHigh: 300 },
      { cLow: 208, cHigh: 748, iLow: 301, iHigh: 400 },
      { cLow: 748, cHigh: 1288, iLow: 401, iHigh: 500 },
    ],
    sources: [
      'Sunlight reacting with traffic fumes (NOₓ + VOCs)',
      'Warm afternoon city plumes',
      'Fuel & solvent vapours',
    ],
    healthEffects:
      'Irritates lungs on contact during sunny afternoons, causing chest tightness and coughing.',
  },
  co: {
    id: 'co',
    label: 'Carbon Monoxide',
    plainName: 'Idling-engine gas',
    chemicalFormula: 'CO',
    unit: 'mg/m³',
    averagingHours: 8,
    minValidSamples: 6,
    breakpoints: [
      { cLow: 0, cHigh: 1.0, iLow: 0, iHigh: 50 },
      { cLow: 1.0, cHigh: 2.0, iLow: 51, iHigh: 100 },
      { cLow: 2.0, cHigh: 10.0, iLow: 101, iHigh: 200 },
      { cLow: 10.0, cHigh: 17.0, iLow: 201, iHigh: 300 },
      { cLow: 17.0, cHigh: 34.0, iLow: 301, iHigh: 400 },
      { cLow: 34.0, cHigh: 51.0, iLow: 401, iHigh: 500 },
    ],
    sources: [
      'Idling cars & two-wheelers in jams',
      'Incomplete burning of wood, coal, or waste',
      'Diesel backup generators',
    ],
    healthEffects:
      'Reduces oxygen delivery to heart and brain, causing tiredness and headaches.',
  },
};

export const POLLUTANT_ORDER: PollutantId[] = ['pm2_5', 'pm10', 'no2', 'so2', 'o3', 'co'];

/**
 * Convert Carbon Monoxide from µg/m³ (Open-Meteo unit) to mg/m³ (CPCB unit).
 */
export function coUgToMg(coUgM3: number): number {
  if (!Number.isFinite(coUgM3) || coUgM3 < 0) return 0;
  return coUgM3 / 1000;
}

/**
 * Compute CPCB sub-index for a single pollutant concentration (already in CPCB units).
 * Guarantees exact category boundary integrity:
 * - C = 0..cHigh of band 0 stays in [0, 50]
 * - Any C > cHigh of band 0 enters band 1 -> [51, 100], etc.
 * - C >= Severe upper limit caps at 500 on the CPCB 0-500 scale.
 */
export function calculateSubIndex(pollutant: PollutantId, concentration: number): number {
  if (!Number.isFinite(concentration) || concentration <= 0) {
    return 0;
  }

  const { breakpoints } = CPCB_POLLUTANTS[pollutant];
  const lastBp = breakpoints[breakpoints.length - 1];

  if (concentration >= lastBp.cHigh) {
    return 500;
  }

  let bp = breakpoints[0];
  for (let i = 0; i < breakpoints.length; i++) {
    const candidate = breakpoints[i];
    if (i === 0) {
      if (concentration >= candidate.cLow && concentration <= candidate.cHigh) {
        bp = candidate;
        break;
      }
    } else if (concentration > candidate.cLow && concentration <= candidate.cHigh) {
      bp = candidate;
      break;
    }
  }

  const raw =
    ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (concentration - bp.cLow) + bp.iLow;

  return Math.min(bp.iHigh, Math.max(bp.iLow, Math.round(raw)));
}

export function exceedsSevereScale(pollutant: PollutantId, concentration: number): boolean {
  if (!Number.isFinite(concentration)) return false;
  const { breakpoints } = CPCB_POLLUTANTS[pollutant];
  return concentration > breakpoints[breakpoints.length - 1].cHigh;
}

export function getAqiCategory(aqi: number): AqiCategoryMeta {
  const clamped = Math.min(500, Math.max(0, Math.round(aqi)));
  return (
    AQI_CATEGORIES.find((cat) => clamped >= cat.range[0] && clamped <= cat.range[1]) ??
    AQI_CATEGORIES[AQI_CATEGORIES.length - 1]
  );
}

export interface HourlyPollutants {
  pm2_5: number | null;
  pm10: number | null;
  no2: number | null;
  so2: number | null;
  o3: number | null;
  /** Open-Meteo raw CO in µg/m³ */
  coUgM3: number | null;
}

export interface PollutantReading {
  id: PollutantId;
  label: string;
  plainName: string;
  chemicalFormula: string;
  unit: string;
  averagingHours: 24 | 8;
  minValidSamples: number;
  averagedValue: number | null;
  instantValue: number | null;
  rawInstantUgM3?: number | null;
  sampleCount: number;
  hasFullWindow: boolean;
  subIndex: number | null;
  exceeds500: boolean;
  category: AqiCategoryMeta | null;
}

export interface CpcbAqiResult {
  aqi: number | null;
  category: AqiCategoryMeta | null;
  predominantPollutant: PollutantId | null;
  meetsMinimumCriteria: boolean;
  hasMinimumWindowCoverage: boolean;
  availablePollutants: number;
  validityNote: string;
  readings: Record<PollutantId, PollutantReading>;
}

/**
 * Compute trailing mean for up to `windowHours` ending at `endIndex` (inclusive).
 */
export function computeTrailingMean(
  series: Array<number | null | undefined>,
  endIndex: number,
  windowHours: number
): { mean: number | null; count: number } {
  if (endIndex < 0 || series.length === 0) {
    return { mean: null, count: 0 };
  }
  const safeEnd = Math.min(endIndex, series.length - 1);
  const start = Math.max(0, safeEnd - windowHours + 1);
  let sum = 0;
  let count = 0;
  for (let i = start; i <= safeEnd; i++) {
    const val = series[i];
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      sum += val;
      count += 1;
    }
  }
  return {
    mean: count > 0 ? sum / count : null,
    count,
  };
}

/**
 * Compute full CPCB Indian National AQI at a given index in an hourly series.
 */
export function calculateCpcbAqiAtHour(
  hourlySeries: HourlyPollutants[],
  hourIndex: number
): CpcbAqiResult {
  const pm25Series = hourlySeries.map((h) => h.pm2_5);
  const pm10Series = hourlySeries.map((h) => h.pm10);
  const no2Series = hourlySeries.map((h) => h.no2);
  const so2Series = hourlySeries.map((h) => h.so2);
  const o3Series = hourlySeries.map((h) => h.o3);
  const coMgSeries = hourlySeries.map((h) =>
    typeof h.coUgM3 === 'number' && Number.isFinite(h.coUgM3) ? coUgToMg(h.coUgM3) : null
  );

  const seriesMap: Record<PollutantId, Array<number | null>> = {
    pm2_5: pm25Series,
    pm10: pm10Series,
    no2: no2Series,
    so2: so2Series,
    o3: o3Series,
    co: coMgSeries,
  };

  const currentHour = hourlySeries[hourIndex];
  const readings = {} as Record<PollutantId, PollutantReading>;

  let maxSubIndex = -1;
  let predominantPollutant: PollutantId | null = null;
  let availablePollutants = 0;
  let sufficientWindows = 0;

  for (const id of POLLUTANT_ORDER) {
    const def = CPCB_POLLUTANTS[id];
    const { mean, count } = computeTrailingMean(seriesMap[id], hourIndex, def.averagingHours);
    const instantRaw =
      id === 'co'
        ? currentHour?.coUgM3 != null
          ? coUgToMg(currentHour.coUgM3)
          : null
        : currentHour?.[id] ?? null;

    const subIndex = mean !== null ? calculateSubIndex(id, mean) : null;
    const category = subIndex !== null ? getAqiCategory(subIndex) : null;
    const hasFullWindow = count >= def.minValidSamples;

    if (subIndex !== null) {
      availablePollutants += 1;
      if (hasFullWindow) sufficientWindows += 1;
      if (subIndex > maxSubIndex) {
        maxSubIndex = subIndex;
        predominantPollutant = id;
      }
    }

    readings[id] = {
      id,
      label: def.label,
      plainName: def.plainName,
      chemicalFormula: def.chemicalFormula,
      unit: def.unit,
      averagingHours: def.averagingHours,
      minValidSamples: def.minValidSamples,
      averagedValue: mean,
      instantValue: instantRaw,
      ...(id === 'co' ? { rawInstantUgM3: currentHour?.coUgM3 ?? null } : {}),
      sampleCount: count,
      hasFullWindow,
      subIndex,
      exceeds500: mean !== null ? exceedsSevereScale(id, mean) : false,
      category,
    };
  }

  const hasPm = readings.pm2_5.subIndex !== null || readings.pm10.subIndex !== null;
  const meetsMinimumCriteria = availablePollutants >= 3 && hasPm;
  const hasMinimumWindowCoverage = sufficientWindows >= 3 && hasPm;
  const aqi = maxSubIndex >= 0 ? maxSubIndex : null;

  let validityNote = '';
  if (aqi === null) {
    validityNote = 'No pollutant readings available for this hour.';
  } else if (!meetsMinimumCriteria) {
    validityNote = `Partial CPCB estimate: only ${availablePollutants} pollutant(s) available (CPCB requires ≥ 3 including PM₂.₅ or PM₁₀).`;
  } else if (!hasMinimumWindowCoverage) {
    validityNote = `Early-window estimate: fewer than 16/24 hours available in trailing window.`;
  } else {
    validityNote = `Meets CPCB criteria (${availablePollutants}/6 pollutants, full averaging windows).`;
  }

  return {
    aqi,
    category: aqi !== null ? getAqiCategory(aqi) : null,
    predominantPollutant,
    meetsMinimumCriteria,
    hasMinimumWindowCoverage,
    availablePollutants,
    validityNote,
    readings,
  };
}
