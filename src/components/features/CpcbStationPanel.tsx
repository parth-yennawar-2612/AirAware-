import { useEffect, useState } from 'react';
import { ExternalLink, KeyRound, RadioTower, RefreshCw, Trash2 } from 'lucide-react';
import { getGoogleMapsUrl } from '../../lib/api';
import {
  DATA_GOV_KEY_STORAGE_KEY,
  fetchNearbyCpcbStations,
  type CpcbStationReading,
} from '../../lib/cpcbStations';

interface CpcbStationPanelProps {
  cityName: string;
  latitude: number;
  longitude: number;
  modelledAqi: number | null;
  onStationsLoaded?: (stations: CpcbStationReading[]) => void;
}

export function CpcbStationPanel({
  cityName,
  latitude,
  longitude,
  modelledAqi,
  onStationsLoaded,
}: CpcbStationPanelProps) {
  const [savedKey, setSavedKey] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return window.localStorage.getItem(DATA_GOV_KEY_STORAGE_KEY) ?? '';
  });
  const [keyInput, setKeyInput] = useState(savedKey);
  const [stations, setStations] = useState<CpcbStationReading[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!savedKey) {
      setStations([]);
      onStationsLoaded?.([]);
      return;
    }

    const controller = new AbortController();
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchNearbyCpcbStations(
          savedKey,
          cityName,
          latitude,
          longitude,
          controller.signal
        );
        setStations(res);
        onStationsLoaded?.(res);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to fetch CPCB stations.');
        setStations([]);
        onStationsLoaded?.([]);
      } finally {
        setLoading(false);
      }
    };
    run();
    return () => controller.abort();
  }, [savedKey, cityName, latitude, longitude, onStationsLoaded]);

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = keyInput.trim();
    if (!trimmed) return;
    window.localStorage.setItem(DATA_GOV_KEY_STORAGE_KEY, trimmed);
    setSavedKey(trimmed);
  };

  const handleClearKey = () => {
    window.localStorage.removeItem(DATA_GOV_KEY_STORAGE_KEY);
    setKeyInput('');
    setSavedKey('');
    setStations([]);
    setError(null);
    onStationsLoaded?.([]);
  };

  return (
    <div className="rounded-3xl bg-subcard border border-subtle p-5 sm:p-6 space-y-4">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#059669] dark:text-[#3EF2B5] font-semibold">
          <RadioTower className="w-3.5 h-3.5" />
          <span>Measured Ground Stations (Optional data.gov.in Key)</span>
        </div>
        <h3 className="font-display text-lg font-bold text-ink mt-0.5">
          Nearby CPCB Monitors vs. Modelled Open-Meteo
        </h3>
        <p className="text-xs text-muted mt-1 max-w-2xl leading-relaxed">
          Open-Meteo gives <strong>modelled</strong> grid estimates ({modelledAqi ?? '—'} AQI).
          Enter a free{' '}
          <a
            href="https://data.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#0284C7] dark:text-[#4CC9F0] underline"
          >
            data.gov.in
          </a>{' '}
          API key to pull <strong>measured</strong> CPCB station sub-indices (resource{' '}
          <code>3b01bcb8</code>). Per CPCB docs, <code>pollutant_avg</code> is already a 0–500
          sub-index, never treated as µg/m³.
        </p>
      </div>

      <form onSubmit={handleSaveKey} className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <KeyRound className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="password"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder="Paste optional free data.gov.in API key..."
            aria-label="Optional data.gov.in API key"
            className="w-full pl-10 pr-3 py-2.5 rounded-xl glass-panel text-xs text-ink placeholder:opacity-50 focus:outline-none focus:border-[#059669]"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2.5 rounded-xl bg-[#059669] text-white font-display font-semibold text-xs hover:brightness-105 transition shrink-0"
        >
          {savedKey ? 'Update Key' : 'Connect Stations'}
        </button>
        {savedKey && (
          <button
            type="button"
            onClick={handleClearKey}
            aria-label="Remove saved data.gov.in API key"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl glass-panel border-[#E14B32]/40 text-xs text-[#E14B32] hover:bg-[#E14B32]/10"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        )}
      </form>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-[#0284C7]">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          <span>Querying CPCB ground stations near {cityName}…</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="text-xs text-[#E14B32] bg-[#E14B32]/10 border border-[#E14B32]/30 rounded-xl px-3 py-2"
        >
          {error}
        </div>
      )}

      {savedKey && !loading && !error && stations.length === 0 && (
        <div className="text-xs text-muted">
          No active CPCB ground stations found matching {cityName} in the current data.gov.in feed.
          Showing Open-Meteo modelled estimate only.
        </div>
      )}

      {stations.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {stations.map((st) => (
            <div key={st.stationName} className="rounded-2xl glass-panel p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#059669]/15 text-[#059669] dark:text-[#3EF2B5] mb-1">
                    Measured · CPCB Station
                  </span>
                  <div className="font-display font-semibold text-sm text-ink">{st.stationName}</div>
                  <div className="text-[11px] text-muted">
                    Updated: {st.lastUpdate || 'Unknown'}
                    {st.distanceKm !== null ? ` · ${st.distanceKm} km away` : ''}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div
                    className="font-display text-2xl font-bold tabular-nums"
                    style={{ color: st.category?.color ?? '#0284C7' }}
                  >
                    {st.stationAqi ?? '—'}
                  </div>
                  <div className="text-[10px] font-semibold text-muted">
                    {st.category?.name ?? 'N/A'}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {st.pollutantSubIndices.map((p) => (
                  <span
                    key={p.pollutantId}
                    className="px-2 py-0.5 rounded-lg bg-subcard border border-subtle text-[11px] text-ink tabular-nums"
                  >
                    {p.pollutantId}: Sub-index <strong>{p.subIndexAvg}</strong>
                  </span>
                ))}
              </div>

              {st.latitude !== null && st.longitude !== null && (
                <a
                  href={getGoogleMapsUrl(st.latitude, st.longitude, st.stationName)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-[#0284C7] dark:text-[#4CC9F0] hover:underline"
                >
                  <span>View station in Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
