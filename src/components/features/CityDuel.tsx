import { useEffect, useState } from 'react';
import { ArrowLeftRight, ExternalLink, RefreshCw, Swords } from 'lucide-react';
import {
  fetchCityAirData,
  getGoogleMapsUrl,
  MAJOR_INDIAN_CITIES,
  type CityAirDataset,
  type CityLocation,
} from '../../lib/api';

interface CityDuelProps {
  primaryDataset: CityAirDataset;
}

export function CityDuel({ primaryDataset }: CityDuelProps) {
  const defaultOpponent =
    MAJOR_INDIAN_CITIES.find((c) => c.name !== primaryDataset.city.name) ?? MAJOR_INDIAN_CITIES[1];

  const [opponentCity, setOpponentCity] = useState<CityLocation>(defaultOpponent);
  const [opponentData, setOpponentData] = useState<CityAirDataset | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (opponentCity.name === primaryDataset.city.name) {
      const alt = MAJOR_INDIAN_CITIES.find((c) => c.name !== primaryDataset.city.name);
      if (alt) setOpponentCity(alt);
    }
  }, [primaryDataset.city.name, opponentCity.name]);

  useEffect(() => {
    const controller = new AbortController();
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchCityAirData(opponentCity, controller.signal);
        setOpponentData(res);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to load second city');
      } finally {
        setLoading(false);
      }
    };
    run();
    return () => controller.abort();
  }, [opponentCity]);

  const aPoint = primaryDataset.hourly[primaryDataset.currentIndex];
  const bPoint = opponentData?.hourly[opponentData.currentIndex];

  const aAqi = aPoint?.aqiResult.aqi ?? null;
  const bAqi = bPoint?.aqiResult.aqi ?? null;

  const aPm = aPoint?.aqiResult.readings.pm2_5.averagedValue ?? aPoint?.pm2_5 ?? null;
  const bPm = bPoint?.aqiResult.readings.pm2_5.averagedValue ?? bPoint?.pm2_5 ?? null;

  let winnerText = 'Comparing live atmospheric feeds…';
  if (aAqi !== null && bAqi !== null) {
    if (aAqi === bAqi) {
      winnerText = `${primaryDataset.city.name} and ${opponentCity.name} currently tie at AQI ${aAqi}.`;
    } else if (aAqi < bAqi) {
      winnerText = `${primaryDataset.city.name} has cleaner air today (${bAqi - aAqi} AQI points lower than ${opponentCity.name}).`;
    } else {
      winnerText = `${opponentCity.name} has cleaner air today (${aAqi - bAqi} AQI points lower than ${primaryDataset.city.name}).`;
    }
  }

  return (
    <div className="rounded-3xl bg-subcard border border-subtle p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#E14B32] dark:text-[#FF7A66] font-semibold">
            <Swords className="w-3.5 h-3.5" />
            <span>City Duel</span>
          </div>
          <h3 className="font-display text-lg font-bold text-ink mt-0.5">
            Compare two cities side by side
          </h3>
        </div>

        <label className="flex items-center gap-2 text-xs text-muted">
          <span>Compare against:</span>
          <select
            value={opponentCity.name}
            onChange={(e) => {
              const found = MAJOR_INDIAN_CITIES.find((c) => c.name === e.target.value);
              if (found) setOpponentCity(found);
            }}
            aria-label="Choose second city for City Duel"
            className="px-3 py-1.5 rounded-xl glass-panel text-ink text-xs focus:outline-none focus:border-[#059669]"
          >
            {MAJOR_INDIAN_CITIES.filter((c) => c.name !== primaryDataset.city.name).map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="px-4 py-3 rounded-2xl glass-panel border-[#059669]/30 text-sm font-medium text-ink flex items-center gap-2.5">
        <ArrowLeftRight className="w-4 h-4 text-[#059669] dark:text-[#3EF2B5] shrink-0" />
        <span>{winnerText}</span>
      </div>

      {error ? (
        <div className="text-xs text-[#E14B32]">{error}</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              city: primaryDataset.city,
              aqi: aAqi,
              cat: aPoint?.aqiResult.category,
              pm25: aPm,
              wind: aPoint?.windSpeed ?? null,
              loadingThis: false,
            },
            {
              city: opponentCity,
              aqi: bAqi,
              cat: bPoint?.aqiResult.category,
              pm25: bPm,
              wind: bPoint?.windSpeed ?? null,
              loadingThis: loading && !opponentData,
            },
          ].map((side) => (
            <div key={side.city.name} className="rounded-2xl glass-panel p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display font-bold text-base text-ink">{side.city.name}</div>
                  <div className="text-[11px] text-muted">Modelled · Open-Meteo CAMS</div>
                </div>

                <a
                  href={getGoogleMapsUrl(side.city.latitude, side.city.longitude, side.city.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-subcard border border-subtle text-[11px] text-[#0284C7] dark:text-[#4CC9F0] hover:border-[#0284C7]"
                >
                  <span>Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {side.loadingThis ? (
                <div className="flex items-center gap-2 text-xs text-muted py-4">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Loading {side.city.name}…</span>
                </div>
              ) : (
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <div
                      className="font-display text-3xl font-bold tabular-nums leading-none"
                      style={{ color: side.cat?.color ?? '#0284C7' }}
                    >
                      {side.aqi ?? '—'}
                    </div>
                    <span
                      className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                      style={{
                        backgroundColor: side.cat?.color ?? '#0284C7',
                        color: side.cat?.textColor ?? '#07131F',
                      }}
                    >
                      {side.cat?.name ?? 'Unavailable'}
                    </span>
                  </div>

                  <div className="text-right text-xs text-muted tabular-nums space-y-1">
                    <div>
                      PM₂.₅ (24h):{' '}
                      <strong className="text-ink">
                        {side.pm25 !== null ? `${side.pm25.toFixed(1)} µg/m³` : '—'}
                      </strong>
                    </div>
                    <div>
                      Wind:{' '}
                      <strong className="text-ink">
                        {side.wind !== null ? `${side.wind.toFixed(1)} km/h` : '—'}
                      </strong>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
