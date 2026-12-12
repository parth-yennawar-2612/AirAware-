import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Compass,
  Droplets,
  LocateFixed,
  MapPin,
  RotateCcw,
  Search,
  Wind,
  Thermometer,
  AlertCircle,
} from 'lucide-react';
import type { CityLocation, HourlyDataPoint } from '../../lib/api';
import { formatCityTime, reverseLocateCity, searchCities } from '../../lib/api';
import { CPCB_POLLUTANTS } from '../../lib/aqi';
import { GlassPanel } from '../GlassPanel';

interface NowSectionProps {
  city: CityLocation;
  activePoint: HourlyDataPoint;
  utcOffsetSeconds: number;
  isForecastPreview: boolean;
  onResetToNow: () => void;
  onSelectCity: (city: CityLocation) => void;
}

const QUICK_CITIES: CityLocation[] = [
  { name: 'New Delhi', admin1: 'Delhi', country: 'India', latitude: 28.6139, longitude: 77.209 },
  { name: 'Mumbai', admin1: 'Maharashtra', country: 'India', latitude: 19.076, longitude: 72.8777 },
  { name: 'Bengaluru', admin1: 'Karnataka', country: 'India', latitude: 12.9716, longitude: 77.5946 },
  { name: 'Kolkata', admin1: 'West Bengal', country: 'India', latitude: 22.5726, longitude: 88.3639 },
  { name: 'Patna', admin1: 'Bihar', country: 'India', latitude: 25.5941, longitude: 85.1376 },
];

function windDegreesToCardinal(deg: number | null): string {
  if (deg === null) return '—';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

export function NowSection({
  city,
  activePoint,
  utcOffsetSeconds,
  isForecastPreview,
  onResetToNow,
  onSelectCity,
}: NowSectionProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const found = await searchCities(trimmed, controller.signal);
        setResults(found);
        setDropdownOpen(true);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setSearchError(err instanceof Error ? err.message : 'City search failed');
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const located = await reverseLocateCity(pos.coords.latitude, pos.coords.longitude);
          onSelectCity(located);
        } catch {
          onSelectCity({
            name: 'Your Location',
            country: '',
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            isUserLocation: true,
          });
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError('Location permission denied. Search for any city instead.');
        } else {
          setGeoError('Could not determine your GPS coordinates. Please search a city.');
        }
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const { aqiResult } = activePoint;
  const aqi = aqiResult.aqi;
  const category = aqiResult.category;
  const predominant = aqiResult.predominantPollutant
    ? CPCB_POLLUTANTS[aqiResult.predominantPollutant]
    : null;
  const aqiColor = category?.color ?? '#4CC9F0';

  return (
    <section id="now" className="relative pt-6 pb-12 md:pt-10 md:pb-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left editorial column: Search + Location + Context + Weather Telemetry */}
        <div className="lg:col-span-7 space-y-6">
          {/* City search & geolocation bar */}
          <div className="space-y-3" ref={searchBoxRef}>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-[#EAF6F6]/60 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onFocus={() => results.length > 0 && setDropdownOpen(true)}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search any city (e.g. Delhi, Pune, Tokyo)..."
                  aria-label="Search city"
                  className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[#0E2233]/90 border border-[#EAF6F6]/15 text-[#EAF6F6] placeholder:text-[#EAF6F6]/45 focus:outline-none focus:border-[#3EF2B5] focus:ring-2 focus:ring-[#3EF2B5]/25 text-sm"
                />

                {dropdownOpen && (results.length > 0 || searching || searchError) && (
                  <div
                    role="listbox"
                    aria-label="City search results"
                    className="absolute left-0 right-0 mt-2 z-30 rounded-2xl bg-[#0E2233] border border-[#EAF6F6]/15 shadow-2xl overflow-hidden max-h-72 overflow-y-auto"
                  >
                    {searching && (
                      <div className="px-4 py-3 text-xs text-[#EAF6F6]/70">
                        Searching Open-Meteo geocoding…
                      </div>
                    )}
                    {searchError && (
                      <div className="px-4 py-3 text-xs text-[#FF7A66]">{searchError}</div>
                    )}
                    {!searching &&
                      results.map((item, idx) => (
                        <button
                          key={`${item.name}-${item.latitude}-${item.longitude}-${idx}`}
                          type="button"
                          onClick={() => {
                            onSelectCity(item);
                            setQuery('');
                            setDropdownOpen(false);
                          }}
                          className="w-full text-left px-4 py-2.5 hover:bg-[#3EF2B5]/10 transition-colors flex items-center justify-between gap-3 border-b border-[#EAF6F6]/5 last:border-0"
                        >
                          <span className="text-sm font-medium text-[#EAF6F6]">
                            {item.name}
                            {item.admin1 ? (
                              <span className="text-[#EAF6F6]/60 font-normal">, {item.admin1}</span>
                            ) : null}
                          </span>
                          <span className="text-xs text-[#4CC9F0] shrink-0">{item.country}</span>
                        </button>
                      ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={locating}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#0E2233]/90 border border-[#4CC9F0]/35 text-[#4CC9F0] hover:bg-[#4CC9F0]/15 transition-colors text-sm font-medium shrink-0 disabled:opacity-60"
              >
                <LocateFixed className={`w-4 h-4 ${locating ? 'animate-spin' : ''}`} />
                <span>{locating ? 'Locating…' : 'Use my location'}</span>
              </button>
            </div>

            {geoError && (
              <div className="flex items-center gap-2 text-xs text-[#FF7A66]" role="alert">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{geoError}</span>
              </div>
            )}

            {/* Quick city switcher */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#EAF6F6]/55 mr-1">Quick cities:</span>
              {QUICK_CITIES.map((qc) => {
                const active = qc.name === city.name;
                return (
                  <button
                    key={qc.name}
                    type="button"
                    onClick={() => onSelectCity(qc)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors border ${
                      active
                        ? 'bg-[#3EF2B5]/15 border-[#3EF2B5]/50 text-[#3EF2B5]'
                        : 'bg-[#0E2233]/60 border-[#EAF6F6]/10 text-[#EAF6F6]/75 hover:border-[#EAF6F6]/30'
                    }`}
                  >
                    {qc.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* City & Timestamp Title */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#3EF2B5]">
                <MapPin className="w-3.5 h-3.5" />
                {city.name}
                {city.admin1 ? `, ${city.admin1}` : ''}
                {city.country ? ` · ${city.country}` : ''}
              </span>

              {isForecastPreview ? (
                <button
                  type="button"
                  onClick={onResetToNow}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#4CC9F0]/20 border border-[#4CC9F0]/45 text-[#4CC9F0] text-xs font-medium hover:bg-[#4CC9F0]/30 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>
                    Sky Preview: {formatCityTime(activePoint.epochSec, utcOffsetSeconds, { includeDay: true })} · Reset to Now
                  </span>
                </button>
              ) : (
                <span className="text-xs text-[#EAF6F6]/60">
                  Local time: {formatCityTime(activePoint.epochSec, utcOffsetSeconds, { includeDay: true })}
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-[1.08] text-[#EAF6F6]">
              {category?.headline ?? 'Reading the atmosphere…'}
            </h1>

            <p className="text-base sm:text-lg text-[#EAF6F6]/80 max-w-2xl leading-relaxed">
              {category?.healthMeaning ??
                'Fetching live pollutant concentrations and meteorological dispersal conditions.'}
            </p>
          </div>

          {/* Asymmetric Telemetry Strip (not a uniform card grid) */}
          <GlassPanel className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#4CC9F0]/12 text-[#4CC9F0]">
                <Wind className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-[#EAF6F6]/60">Wind</div>
                <div className="font-display font-semibold tabular-nums text-sm sm:text-base">
                  {activePoint.windSpeed !== null ? `${activePoint.windSpeed.toFixed(1)} km/h` : '—'}{' '}
                  <span className="text-[#EAF6F6]/65 font-normal">
                    ({windDegreesToCardinal(activePoint.windDirection)})
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#3EF2B5]/12 text-[#3EF2B5]">
                <Droplets className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-[#EAF6F6]/60">Humidity</div>
                <div className="font-display font-semibold tabular-nums text-sm sm:text-base">
                  {activePoint.humidity !== null ? `${Math.round(activePoint.humidity)}%` : '—'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#FF7A66]/12 text-[#FF7A66]">
                <Thermometer className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-[#EAF6F6]/60">Temperature</div>
                <div className="font-display font-semibold tabular-nums text-sm sm:text-base">
                  {activePoint.temperature !== null ? `${activePoint.temperature.toFixed(1)}°C` : '—'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#EAF6F6]/8 text-[#EAF6F6]/80">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-[#EAF6F6]/60">Main Pollutant</div>
                <div className="font-display font-semibold text-sm sm:text-base">
                  {predominant ? predominant.chemicalFormula : '—'}
                </div>
              </div>
            </div>
          </GlassPanel>
        </div>

        {/* Right column: Breathing AQI Orb */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center">
          <div className="relative flex items-center justify-center w-64 h-64 sm:w-80 sm:h-80">
            {/* Outer breathing atmospheric halo */}
            <motion.div
              aria-hidden="true"
              animate={{
                scale: [1, 1.07, 1],
                opacity: [0.35, 0.58, 0.35],
              }}
              transition={{
                duration: aqi && aqi > 200 ? 6.5 : 4.5,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute inset-2 rounded-full blur-2xl"
              style={{
                background: `radial-gradient(circle, ${aqiColor}66 0%, ${aqiColor}14 60%, transparent 75%)`,
              }}
            />

            {/* Crisp glass ring */}
            <motion.div
              animate={{ scale: [1, 1.022, 1] }}
              transition={{
                duration: aqi && aqi > 200 ? 6.5 : 4.5,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="relative w-56 h-56 sm:w-68 sm:h-68 rounded-full glass-panel-elevated flex flex-col items-center justify-center text-center p-6"
              style={{
                borderColor: `${aqiColor}66`,
                boxShadow: `0 0 60px -15px ${aqiColor}66, inset 0 0 36px -14px ${aqiColor}33`,
              }}
            >
              <span className="text-[11px] uppercase tracking-[0.2em] text-[#EAF6F6]/65 font-medium">
                Indian CPCB AQI
              </span>

              <div
                className="font-display text-6xl sm:text-7xl font-bold tabular-nums leading-none my-2"
                style={{ color: aqiColor }}
              >
                {aqi !== null ? aqi : '—'}
              </div>

              <span
                className="px-3.5 py-1 rounded-full text-xs font-bold tracking-wide uppercase"
                style={{
                  backgroundColor: aqiColor,
                  color: category?.textColor ?? '#07131F',
                }}
              >
                {category?.name ?? 'Unavailable'}
              </span>

              <span className="mt-3 text-xs text-[#EAF6F6]/70">
                {predominant
                  ? `Driven by ${predominant.chemicalFormula} (${predominant.averagingHours}h avg)`
                  : 'Waiting for pollutant readings'}
              </span>
            </motion.div>
          </div>

          <p className="mt-3 text-xs text-center text-[#EAF6F6]/55 max-w-xs">
            Background sky haze, particle count, and drift speed respond live to this AQI and{' '}
            {activePoint.windSpeed !== null ? `${activePoint.windSpeed.toFixed(0)} km/h` : ''} wind.
          </p>
        </div>
      </div>
    </section>
  );
}
