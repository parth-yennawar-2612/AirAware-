import { getAqiCategory, type AqiCategoryMeta } from './aqi';

/**
 * Official data.gov.in OGD Resource:
 * "Real time Air Quality Index from various locations" (CPCB)
 * Resource ID: 3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69
 *
 * CRITICAL DOCUMENTATION NOTE:
 * In this dataset, `pollutant_avg`, `pollutant_min`, and `pollutant_max` are
 * CPCB AQI SUB-INDICES (0–500), NOT raw concentrations (µg/m³ or mg/m³).
 * Overall station AQI = max(sub-index) across the station's pollutants.
 */
export const DATA_GOV_CPCB_RESOURCE_ID = '3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69';
export const DATA_GOV_KEY_STORAGE_KEY = 'airaware_datagov_api_key';

export interface DataGovRawRecord {
  country?: string;
  state?: string;
  city?: string;
  station?: string;
  last_update?: string;
  latitude?: string | number;
  longitude?: string | number;
  pollutant_id?: string;
  pollutant_min?: string | number;
  pollutant_max?: string | number;
  pollutant_avg?: string | number;
  pollutant_unit?: string;
}

export interface CpcbStationPollutantSubIndex {
  pollutantId: string;
  subIndexAvg: number;
  subIndexMin: number | null;
  subIndexMax: number | null;
}

export interface CpcbStationReading {
  stationName: string;
  city: string;
  state: string;
  lastUpdate: string;
  latitude: number | null;
  longitude: number | null;
  distanceKm: number | null;
  /** Station overall AQI = max(pollutant sub-indices) */
  stationAqi: number | null;
  category: AqiCategoryMeta | null;
  predominantPollutant: string | null;
  pollutantSubIndices: CpcbStationPollutantSubIndex[];
}

function parseFiniteNumber(val: string | number | undefined): number | null {
  if (val === undefined || val === null || val === 'NA' || val === '') return null;
  const n = typeof val === 'number' ? val : Number(String(val).trim());
  return Number.isFinite(n) ? n : null;
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Group raw data.gov.in CPCB station rows into station objects.
 * Never passes `pollutant_avg` through concentration breakpoints because
 * data.gov.in already publishes CPCB sub-indices (0-500).
 */
export function groupCpcbStationRecords(
  records: DataGovRawRecord[],
  targetLat: number,
  targetLon: number
): CpcbStationReading[] {
  const byStation = new Map<string, CpcbStationReading>();

  for (const row of records) {
    const stationName = row.station?.trim();
    const pollutantId = row.pollutant_id?.trim();
    const subAvg = parseFiniteNumber(row.pollutant_avg);
    if (!stationName || !pollutantId || subAvg === null || subAvg < 0 || subAvg > 500) {
      continue;
    }

    const lat = parseFiniteNumber(row.latitude);
    const lon = parseFiniteNumber(row.longitude);
    const dist =
      lat !== null && lon !== null ? Number(haversineKm(targetLat, targetLon, lat, lon).toFixed(1)) : null;

    let entry = byStation.get(stationName);
    if (!entry) {
      entry = {
        stationName,
        city: row.city?.trim() ?? '',
        state: row.state?.trim() ?? '',
        lastUpdate: row.last_update?.trim() ?? '',
        latitude: lat,
        longitude: lon,
        distanceKm: dist,
        stationAqi: null,
        category: null,
        predominantPollutant: null,
        pollutantSubIndices: [],
      };
      byStation.set(stationName, entry);
    }

    entry.pollutantSubIndices.push({
      pollutantId,
      subIndexAvg: Math.round(subAvg),
      subIndexMin: parseFiniteNumber(row.pollutant_min),
      subIndexMax: parseFiniteNumber(row.pollutant_max),
    });
  }

  const stations = Array.from(byStation.values()).map((st) => {
    let maxSub = -1;
    let dominant: string | null = null;
    for (const p of st.pollutantSubIndices) {
      if (p.subIndexAvg > maxSub) {
        maxSub = p.subIndexAvg;
        dominant = p.pollutantId;
      }
    }
    const stationAqi = maxSub >= 0 ? Math.min(500, maxSub) : null;
    return {
      ...st,
      stationAqi,
      category: stationAqi !== null ? getAqiCategory(stationAqi) : null,
      predominantPollutant: dominant,
    };
  });

  return stations.sort((a, b) => {
    if (a.distanceKm !== null && b.distanceKm !== null) {
      return a.distanceKm - b.distanceKm;
    }
    return (b.stationAqi ?? -1) - (a.stationAqi ?? -1);
  });
}

function normalizeCityFilterName(cityName: string): string {
  const lower = cityName.trim().toLowerCase();
  if (lower === 'new delhi') return 'Delhi';
  if (lower === 'bangalore') return 'Bengaluru';
  return cityName.trim();
}

export async function fetchNearbyCpcbStations(
  apiKey: string,
  cityName: string,
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<CpcbStationReading[]> {
  const key = apiKey.trim();
  if (!key) return [];

  const filterCity = normalizeCityFilterName(cityName);
  const baseUrl = `https://api.data.gov.in/resource/${DATA_GOV_CPCB_RESOURCE_ID}`;

  const tryFetch = async (withCityFilter: boolean) => {
    const params = new URLSearchParams({
      'api-key': key,
      format: 'json',
      limit: '200',
    });
    if (withCityFilter && filterCity) {
      params.set('filters[city]', filterCity);
    }
    let res: Response;
    try {
      res = await fetch(`${baseUrl}?${params.toString()}`, { signal });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      throw new Error(
        'Could not reach data.gov.in from the browser (check your API key, internet connection, or CORS restriction on api.data.gov.in).'
      );
    }
    if (!res.ok) {
      throw new Error(`data.gov.in returned HTTP ${res.status}. Verify your API key.`);
    }
    const payload = (await res.json()) as {
      records?: DataGovRawRecord[];
      status?: string;
      message?: string;
    };
    if (payload.status === 'error') {
      throw new Error(payload.message || 'data.gov.in rejected the request.');
    }
    return groupCpcbStationRecords(payload.records ?? [], latitude, longitude);
  };

  const cityMatches = await tryFetch(true);
  if (cityMatches.length > 0) return cityMatches.slice(0, 6);

  // Fallback: fetch broader list and take closest stations within 120 km
  const broader = await tryFetch(false);
  return broader.filter((s) => s.distanceKm === null || s.distanceKm <= 120).slice(0, 6);
}
