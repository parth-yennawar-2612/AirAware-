import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { ExternalLink, Globe2, RefreshCw } from 'lucide-react';
import {
  fetchMajorCitiesSnapshots,
  getGoogleMapsUrl,
  type CityLocation,
  type MajorCitySnapshot,
} from '../../lib/api';
import { GlassPanel } from '../GlassPanel';

interface CityMapSectionProps {
  activeCityName: string;
  onSelectCity: (city: CityLocation) => void;
}

export function CityMapSection({ activeCityName, onSelectCity }: CityMapSectionProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [snapshots, setSnapshots] = useState<MajorCitySnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSnapshots = async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMajorCitiesSnapshots(signal);
      setSnapshots(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Unable to load Indian city comparison.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    loadSnapshots(controller.signal);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [22.2, 79.4],
      zoom: 4,
      minZoom: 4,
      maxZoom: 10,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const bounds = L.latLngBounds([8.5, 68.5], [33.5, 91.5]);
    map.fitBounds(bounds, { padding: [18, 18] });

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    for (const snap of snapshots) {
      const isSelected = snap.city.name === activeCityName;
      const marker = L.circleMarker([snap.city.latitude, snap.city.longitude], {
        radius: isSelected ? 12 : 9,
        color: isSelected ? '#0B1D2E' : snap.color,
        weight: isSelected ? 3 : 2,
        fillColor: snap.color,
        fillOpacity: 0.85,
      });

      const gmapsUrl = getGoogleMapsUrl(snap.city.latitude, snap.city.longitude, snap.city.name);
      marker.bindPopup(
        `<div style="min-width:165px">
          <div style="font-weight:700;font-size:14px;margin-bottom:4px">${snap.city.name}</div>
          <div style="font-size:13px">CPCB AQI: <strong style="color:${snap.color}">${
            snap.aqi ?? '—'
          } (${snap.categoryName})</strong></div>
          <div style="font-size:11px;opacity:0.8;margin-top:3px">PM₂.₅: ${
            snap.pm25 !== null ? `${snap.pm25.toFixed(1)} µg/m³` : '—'
          } · Wind: ${snap.windSpeed !== null ? `${snap.windSpeed.toFixed(0)} km/h` : '—'}</div>
          <a href="${gmapsUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:6px;font-size:11px;color:#0284C7;text-decoration:underline">Open in Google Maps ↗</a>
        </div>`
      );

      marker.on('click', () => {
        onSelectCity(snap.city);
      });

      marker.addTo(group);
    }
  }, [snapshots, activeCityName, onSelectCity]);

  const sortedSnapshots = [...snapshots].sort((a, b) => (b.aqi ?? -1) - (a.aqi ?? -1));

  return (
    <section id="map" className="py-4">
      <div className="mb-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[#0284C7] dark:text-[#4CC9F0] font-semibold">
            <Globe2 className="w-3.5 h-3.5" />
            India City Map
          </span>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-ink mt-1">
            Compare live CPCB AQI across major Indian cities
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={getGoogleMapsUrl(22.4, 79.2, activeCityName)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-panel border-[#0284C7]/35 text-xs font-medium text-[#0284C7] dark:text-[#4CC9F0] hover:border-[#0284C7]"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open in Google Maps</span>
          </a>
          <button
            type="button"
            onClick={() => loadSnapshots()}
            disabled={loading}
            className="inline-flex items-center gap-2 self-start md:self-auto px-3.5 py-2 rounded-xl glass-panel text-xs font-medium text-ink hover:border-[#0284C7]/50 transition disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Refreshing cities…' : 'Refresh map data'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <GlassPanel className="lg:col-span-7 p-3 overflow-hidden min-h-[380px] flex flex-col">
          <div
            ref={mapContainerRef}
            className="w-full flex-1 min-h-[360px] rounded-2xl overflow-hidden"
            aria-label="Interactive map of Indian cities air quality"
          />
        </GlassPanel>

        <GlassPanel elevated className="lg:col-span-5 p-5 sm:p-6 flex flex-col">
          <div className="text-xs uppercase tracking-wider text-muted font-semibold mb-3">
            Live Ranking (Click city to inspect window)
          </div>

          {error ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 py-8">
              <p className="text-sm text-[#E14B32]">{error}</p>
              <button
                type="button"
                onClick={() => loadSnapshots()}
                className="px-4 py-2 rounded-xl bg-[#0284C7]/15 border border-[#0284C7]/40 text-xs font-medium text-[#0284C7]"
              >
                Retry
              </button>
            </div>
          ) : loading && snapshots.length === 0 ? (
            <div className="space-y-2.5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-12 rounded-xl bg-subcard animate-pulse"
                  aria-hidden="true"
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2 max-h-[360px] overflow-y-auto dark-scrollbar pr-1">
              {sortedSnapshots.map((snap) => {
                const isSelected = snap.city.name === activeCityName;
                return (
                  <button
                    key={snap.city.name}
                    type="button"
                    onClick={() => {
                      onSelectCity(snap.city);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`w-full text-left px-4 py-2.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#059669]/12 border-[#059669]/60'
                        : 'bg-subcard border-subtle hover:border-[#0284C7]/40'
                    }`}
                  >
                    <div>
                      <div className="font-display font-semibold text-sm text-ink">
                        {snap.city.name}
                      </div>
                      <div className="text-[11px] text-muted">
                        PM₂.₅ {snap.pm25 !== null ? `${snap.pm25.toFixed(0)} µg/m³` : '—'} · Wind{' '}
                        {snap.windSpeed !== null ? `${snap.windSpeed.toFixed(0)} km/h` : '—'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-xs font-medium text-muted">{snap.categoryName}</span>
                      <span
                        className="px-2.5 py-1 rounded-full font-display font-bold text-xs tabular-nums"
                        style={{
                          backgroundColor: snap.color,
                          color:
                            snap.categoryName === 'Very Poor' || snap.categoryName === 'Severe'
                              ? '#EAF6F6'
                              : '#07131F',
                        }}
                      >
                        {snap.aqi ?? '—'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </GlassPanel>
      </div>
    </section>
  );
}
