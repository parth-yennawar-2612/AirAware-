import { calculateCpcbAqiAtHour, type CpcbAqiResult, type HourlyPollutants } from './aqi';

export interface CityLocation {
  name: string;
  admin1?: string;
  country: string;
  latitude: number;
  longitude: number;
  utcOffsetSeconds?: number;
  isUserLocation?: boolean;
}

export interface HourlyDataPoint extends HourlyPollutants {
  /** UTC epoch seconds */
  epochSec: number;
  /** Temperature in °C */
  temperature: number | null;
  /** Relative humidity in % */
  humidity: number | null;
  /** Wind speed at 10m in km/h */
  windSpeed: number | null;
  /** Wind direction at 10m in degrees (0-360) */
  windDirection: number | null;
  /** Precomputed CPCB AQI using trailing 24h/8h averages ending at this hour */
  aqiResult: CpcbAqiResult;
}

export interface CityAirDataset {
  city: CityLocation;
  utcOffsetSeconds: number;
  hourly: HourlyDataPoint[];
  /** Index in `hourly` closest to current time */
  currentIndex: number;
  fetchedAtIso: string;
}

export interface MajorCitySnapshot {
  city: CityLocation;
  aqi: number | null;
  categoryName: string;
  color: string;
  pm25: number | null;
  windSpeed: number | null;
  temperature: number | null;
  predominantPollutant: string | null;
}

export class NetworkOfflineError extends Error {
  constructor(message = 'You appear to be offline. Reconnect to fetch live Open-Meteo air quality data.') {
    super(message);
    this.name = 'NetworkOfflineError';
  }
}

export class ApiResponseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiResponseError';
  }
}

export const DEFAULT_CITY: CityLocation = {
  name: 'New Delhi',
  admin1: 'Delhi',
  country: 'India',
  latitude: 28.6139,
  longitude: 77.209,
};

export const MAJOR_INDIAN_CITIES: CityLocation[] = [
  { name: 'New Delhi', admin1: 'Delhi', country: 'India', latitude: 28.6139, longitude: 77.209 },
  { name: 'Mumbai', admin1: 'Maharashtra', country: 'India', latitude: 19.076, longitude: 72.8777 },
  { name: 'Bengaluru', admin1: 'Karnataka', country: 'India', latitude: 12.9716, longitude: 77.5946 },
  { name: 'Kolkata', admin1: 'West Bengal', country: 'India', latitude: 22.5726, longitude: 88.3639 },
  { name: 'Chennai', admin1: 'Tamil Nadu', country: 'India', latitude: 13.0827, longitude: 80.2707 },
  { name: 'Hyderabad', admin1: 'Telangana', country: 'India', latitude: 17.385, longitude: 78.4867 },
  { name: 'Pune', admin1: 'Maharashtra', country: 'India', latitude: 18.5204, longitude: 73.8567 },
  { name: 'Ahmedabad', admin1: 'Gujarat', country: 'India', latitude: 23.0225, longitude: 72.5714 },
  { name: 'Jaipur', admin1: 'Rajasthan', country: 'India', latitude: 26.9124, longitude: 75.7873 },
  { name: 'Lucknow', admin1: 'Uttar Pradesh', country: 'India', latitude: 26.8467, longitude: 80.9462 },
  { name: 'Patna', admin1: 'Bihar', country: 'India', latitude: 25.5941, longitude: 85.1376 },
];

interface OpenMeteoAirResponse {
  utc_offset_seconds?: number;
  hourly?: {
    time?: number[];
    pm10?: Array<number | null>;
    pm2_5?: Array<number | null>;
    carbon_monoxide?: Array<number | null>;
    nitrogen_dioxide?: Array<number | null>;
    sulphur_dioxide?: Array<number | null>;
    ozone?: Array<number | null>;
  };
}

interface OpenMeteoWeatherResponse {
  utc_offset_seconds?: number;
  hourly?: {
    time?: number[];
    temperature_2m?: Array<number | null>;
    relative_humidity_2m?: Array<number | null>;
    wind_speed_10m?: Array<number | null>;
    wind_direction_10m?: Array<number | null>;
  };
}

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new NetworkOfflineError();
  }

  let res: Response;
  try {
    res = await fetch(url, { signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new NetworkOfflineError();
    }
    throw new ApiResponseError('Unable to reach Open-Meteo servers. Check your connection and retry.');
  }

  if (!res.ok) {
    throw new ApiResponseError(`Open-Meteo returned HTTP ${res.status}. Please try again shortly.`);
  }

  return (await res.json()) as T;
}

function buildHourlySeries(
  air: OpenMeteoAirResponse,
  weather: OpenMeteoWeatherResponse
): { hourly: HourlyDataPoint[]; currentIndex: number; utcOffsetSeconds: number } {
  const times = air.hourly?.time ?? [];
  if (times.length === 0) {
    throw new ApiResponseError('Open-Meteo returned an empty hourly series for this location.');
  }

  const weatherByTime = new Map<
    number,
    { temp: number | null; humidity: number | null; windSpeed: number | null; windDir: number | null }
  >();
  const wTimes = weather.hourly?.time ?? [];
  for (let i = 0; i < wTimes.length; i++) {
    weatherByTime.set(wTimes[i], {
      temp: weather.hourly?.temperature_2m?.[i] ?? null,
      humidity: weather.hourly?.relative_humidity_2m?.[i] ?? null,
      windSpeed: weather.hourly?.wind_speed_10m?.[i] ?? null,
      windDir: weather.hourly?.wind_direction_10m?.[i] ?? null,
    });
  }

  const rawPollutants: HourlyPollutants[] = times.map((_, i) => ({
    pm2_5: air.hourly?.pm2_5?.[i] ?? null,
    pm10: air.hourly?.pm10?.[i] ?? null,
    no2: air.hourly?.nitrogen_dioxide?.[i] ?? null,
    so2: air.hourly?.sulphur_dioxide?.[i] ?? null,
    o3: air.hourly?.ozone?.[i] ?? null,
    coUgM3: air.hourly?.carbon_monoxide?.[i] ?? null,
  }));

  const hourly: HourlyDataPoint[] = times.map((epochSec, i) => {
    const w = weatherByTime.get(epochSec);
    return {
      ...rawPollutants[i],
      epochSec,
      temperature: w?.temp ?? null,
      humidity: w?.humidity ?? null,
      windSpeed: w?.windSpeed ?? null,
      windDirection: w?.windDir ?? null,
      aqiResult: calculateCpcbAqiAtHour(rawPollutants, i),
    };
  });

  const nowSec = Math.floor(Date.now() / 1000);
  let currentIndex = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < hourly.length; i++) {
    const diff = Math.abs(hourly[i].epochSec - nowSec);
    if (diff < bestDiff && hourly[i].aqiResult.aqi !== null) {
      bestDiff = diff;
      currentIndex = i;
    }
  }

  return {
    hourly,
    currentIndex,
    utcOffsetSeconds: air.utc_offset_seconds ?? weather.utc_offset_seconds ?? 19800,
  };
}

export function getGoogleMapsUrl(latitude: number, longitude: number, label?: string): string {
  const query = label
    ? `${latitude.toFixed(5)},${longitude.toFixed(5)} (${label})`
    : `${latitude.toFixed(5)},${longitude.toFixed(5)}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export async function fetchCityAirData(
  city: CityLocation,
  signal?: AbortSignal
): Promise<CityAirDataset> {
  const lat = city.latitude.toFixed(4);
  const lon = city.longitude.toFixed(4);

  const airUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality` +
    `?latitude=${lat}&longitude=${lon}` +
    `&hourly=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone` +
    `&past_days=5&forecast_days=4&timezone=auto&timeformat=unixtime`;

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lat}&longitude=${lon}` +
    `&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m` +
    `&past_days=5&forecast_days=4&timezone=auto&timeformat=unixtime`;

  const [air, weather] = await Promise.all([
    fetchJson<OpenMeteoAirResponse>(airUrl, signal),
    fetchJson<OpenMeteoWeatherResponse>(weatherUrl, signal),
  ]);

  const { hourly, currentIndex, utcOffsetSeconds } = buildHourlySeries(air, weather);

  return {
    city: { ...city, utcOffsetSeconds },
    utcOffsetSeconds,
    hourly,
    currentIndex,
    fetchedAtIso: new Date().toISOString(),
  };
}

interface GeocodingResponse {
  results?: Array<{
    name: string;
    admin1?: string;
    country?: string;
    latitude: number;
    longitude: number;
  }>;
}

export async function searchCities(query: string, signal?: AbortSignal): Promise<CityLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url =
    `https://geocoding-api.open-meteo.com/v1/search` +
    `?name=${encodeURIComponent(trimmed)}&count=8&language=en&format=json`;

  const data = await fetchJson<GeocodingResponse>(url, signal);
  return (data.results ?? []).map((r) => ({
    name: r.name,
    admin1: r.admin1,
    country: r.country ?? '',
    latitude: r.latitude,
    longitude: r.longitude,
  }));
}

export async function reverseLocateCity(
  latitude: number,
  longitude: number
): Promise<CityLocation> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (res.ok) {
      const data = (await res.json()) as {
        address?: {
          city?: string;
          town?: string;
          village?: string;
          suburb?: string;
          state?: string;
          country?: string;
        };
      };
      const name =
        data.address?.city ??
        data.address?.town ??
        data.address?.suburb ??
        data.address?.village ??
        'Your Location';
      return {
        name,
        admin1: data.address?.state,
        country: data.address?.country ?? '',
        latitude,
        longitude,
        isUserLocation: true,
      };
    }
  } catch {
    // Graceful coordinate-only fallback when reverse geocoding is unavailable
  }

  return {
    name: `Your Location (${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°)`,
    country: '',
    latitude,
    longitude,
    isUserLocation: true,
  };
}

export async function fetchMajorCitiesSnapshots(
  signal?: AbortSignal
): Promise<MajorCitySnapshot[]> {
  const lats = MAJOR_INDIAN_CITIES.map((c) => c.latitude.toFixed(4)).join(',');
  const lons = MAJOR_INDIAN_CITIES.map((c) => c.longitude.toFixed(4)).join(',');

  const airUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality` +
    `?latitude=${lats}&longitude=${lons}` +
    `&hourly=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone` +
    `&past_days=1&forecast_days=1&timezone=Asia%2FKolkata&timeformat=unixtime`;

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lats}&longitude=${lons}` +
    `&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m` +
    `&past_days=1&forecast_days=1&timezone=Asia%2FKolkata&timeformat=unixtime`;

  const [airRaw, weatherRaw] = await Promise.all([
    fetchJson<OpenMeteoAirResponse | OpenMeteoAirResponse[]>(airUrl, signal),
    fetchJson<OpenMeteoWeatherResponse | OpenMeteoWeatherResponse[]>(weatherUrl, signal),
  ]);

  const airList = Array.isArray(airRaw) ? airRaw : [airRaw];
  const weatherList = Array.isArray(weatherRaw) ? weatherRaw : [weatherRaw];

  return MAJOR_INDIAN_CITIES.map((city, idx) => {
    const air = airList[idx];
    const weather = weatherList[idx];
    if (!air?.hourly?.time?.length) {
      return {
        city,
        aqi: null,
        categoryName: 'Unavailable',
        color: '#64748B',
        pm25: null,
        windSpeed: null,
        temperature: null,
        predominantPollutant: null,
      };
    }

    const { hourly, currentIndex } = buildHourlySeries(air, weather ?? {});
    const current = hourly[currentIndex];
    return {
      city,
      aqi: current.aqiResult.aqi,
      categoryName: current.aqiResult.category?.name ?? 'Unavailable',
      color: current.aqiResult.category?.color ?? '#64748B',
      pm25: current.pm2_5,
      windSpeed: current.windSpeed,
      temperature: current.temperature,
      predominantPollutant: current.aqiResult.predominantPollutant,
    };
  });
}

/**
 * Format an epoch timestamp in the target city's local timezone using utcOffsetSeconds.
 */
export function formatCityTime(
  epochSec: number,
  utcOffsetSeconds: number,
  options: { includeDay?: boolean } = {}
): string {
  const shifted = new Date((epochSec + utcOffsetSeconds) * 1000);
  const hours = shifted.getUTCHours();
  const minutes = shifted.getUTCMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  const hh = `${h12}:${minutes.toString().padStart(2, '0')} ${ampm}`;

  if (!options.includeDay) return hh;

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${days[shifted.getUTCDay()]}, ${shifted.getUTCDate()} ${months[shifted.getUTCMonth()]} · ${hh}`;
}

export function getCityLocalHour(epochSec: number, utcOffsetSeconds: number): number {
  const shifted = new Date((epochSec + utcOffsetSeconds) * 1000);
  return shifted.getUTCHours();
}
