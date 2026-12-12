import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  Compass,
  Droplets,
  ExternalLink,
  Languages,
  LocateFixed,
  MapPin,
  Moon,
  PlayCircle,
  RadioTower,
  RefreshCw,
  Search,
  Share2,
  Sun,
  Thermometer,
  WifiOff,
  Wind,
} from 'lucide-react';
import {
  DEFAULT_CITY,
  fetchCityAirData,
  formatCityTime,
  getCityLocalHour,
  getGoogleMapsUrl,
  NetworkOfflineError,
  reverseLocateCity,
  searchCities,
  type CityAirDataset,
  type CityLocation,
} from './lib/api';
import { CPCB_POLLUTANTS } from './lib/aqi';
import { TRANSLATIONS, type Language } from './lib/i18n';
import type { CpcbStationReading } from './lib/cpcbStations';
import { runPm25Regression } from './lib/prediction';
import { AirWindowCanvas } from './components/AirWindowCanvas';
import { CircularTimeDial } from './components/CircularTimeDial';
import { GlassPanel } from './components/GlassPanel';
import { TermExplainer } from './components/TermExplainer';
import { ActivityPlanner } from './components/features/ActivityPlanner';
import { AskAirAware } from './components/features/AskAirAware';
import { CityDuel } from './components/features/CityDuel';
import { CpcbStationPanel } from './components/features/CpcbStationPanel';
import { HowItWorksModal } from './components/features/HowItWorksModal';
import { JudgeTourModal } from './components/features/JudgeTourModal';
import { ShareCardModal } from './components/features/ShareCardModal';
import { PollutantLabSection } from './components/sections/PollutantLabSection';
import { ForecastSection } from './components/sections/ForecastSection';
import { PredictionSection } from './components/sections/PredictionSection';
import { WhyPollutedSection } from './components/sections/WhyPollutedSection';
import { HealthShieldSection } from './components/sections/HealthShieldSection';
import { BreathMeterSection } from './components/sections/BreathMeterSection';
import { CityMapSection } from './components/sections/CityMapSection';
import { ActionsSection } from './components/sections/ActionsSection';
import { SustainabilitySection } from './components/sections/SustainabilitySection';

export type QuestionKey = 'outside' | 'why' | 'next';

const QUICK_CITIES: CityLocation[] = [
  { name: 'New Delhi', admin1: 'Delhi', country: 'India', latitude: 28.6139, longitude: 77.209 },
  { name: 'Mumbai', admin1: 'Maharashtra', country: 'India', latitude: 19.076, longitude: 72.8777 },
  { name: 'Bengaluru', admin1: 'Karnataka', country: 'India', latitude: 12.9716, longitude: 77.5946 },
  { name: 'Kolkata', admin1: 'West Bengal', country: 'India', latitude: 22.5726, longitude: 88.3639 },
  { name: 'Pune', admin1: 'Maharashtra', country: 'India', latitude: 18.5204, longitude: 73.8567 },
];

export function App() {
  // Light theme as default
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [lang, setLang] = useState<Language>('en');
  const t = TRANSLATIONS[lang];

  const [city, setCity] = useState<CityLocation>(DEFAULT_CITY);
  const [dataset, setDataset] = useState<CityAirDataset | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  // Question panels + expandable detail drawers
  const [activeQuestion, setActiveQuestion] = useState<QuestionKey>('outside');
  const [outsideDetailsOpen, setOutsideDetailsOpen] = useState<boolean>(false);
  const [whyDetailsOpen, setWhyDetailsOpen] = useState<boolean>(false);
  const [nextDetailsOpen, setNextDetailsOpen] = useState<boolean>(false);

  // Modals & optional measured CPCB stations
  const [shareOpen, setShareOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [howOpen, setHowOpen] = useState(false);
  const [cpcbStations, setCpcbStations] = useState<CpcbStationReading[]>([]);

  // City search state
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const loadCity = useCallback(async (targetCity: CityLocation, signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCityAirData(targetCity, signal);
      setDataset(data);
      setSelectedIndex(data.currentIndex);
      setIsOffline(false);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (err instanceof NetworkOfflineError) {
        setIsOffline(true);
      }
      setError(err instanceof Error ? err.message : 'Unable to fetch air quality data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadCity(city, controller.signal);
    return () => controller.abort();
  }, [city, loadCity]);

  useEffect(() => {
    const onOffline = () => setIsOffline(true);
    const onOnline = () => {
      setIsOffline(false);
      loadCity(city);
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [city, loadCity]);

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
          setCity(located);
        } catch {
          setCity({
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
        setGeoError(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Search for any city instead.'
            : 'Could not read GPS coordinates. Please search a city.'
        );
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const activePoint =
    dataset && dataset.hourly[selectedIndex]
      ? dataset.hourly[selectedIndex]
      : dataset
        ? dataset.hourly[dataset.currentIndex]
        : null;

  const backtestReport = useMemo(() => {
    if (!dataset) {
      return {
        points: [],
        mae: null,
        rmse: null,
        r2: null,
        yesterdayBaselineMae: null,
        yesterdayBaselineRmse: null,
        beatsYesterday: null,
        trainingSamples: 0,
        backtestSamples: 0,
        featureWeights: [],
        note: '',
      };
    }
    return runPm25Regression(dataset.hourly, dataset.currentIndex, dataset.utcOffsetSeconds);
  }, [dataset]);

  const minDialOffset = dataset ? Math.max(-24, -dataset.currentIndex) : -24;
  const maxDialOffset = dataset
    ? Math.min(72, dataset.hourly.length - 1 - dataset.currentIndex)
    : 72;
  const currentDialOffset = dataset ? selectedIndex - dataset.currentIndex : 0;

  const setDialOffset = useCallback(
    (nextOffset: number) => {
      if (!dataset) return;
      const clamped = Math.max(minDialOffset, Math.min(maxDialOffset, nextOffset));
      setSelectedIndex(dataset.currentIndex + clamped);
    },
    [dataset, minDialOffset, maxDialOffset]
  );

  const aqi = activePoint?.aqiResult.aqi ?? null;
  const category = activePoint?.aqiResult.category ?? null;
  const aqiColor = category?.color ?? '#0284C7';
  const catTranslation = category ? t.categories[category.name] : null;
  const predominant = activePoint?.aqiResult.predominantPollutant
    ? CPCB_POLLUTANTS[activePoint.aqiResult.predominantPollutant]
    : null;

  const windowLocalHour =
    activePoint && dataset
      ? getCityLocalHour(activePoint.epochSec, dataset.utcOffsetSeconds)
      : 14;

  const closestMeasuredStation = cpcbStations[0] ?? null;
  const outsideVerdict =
    catTranslation?.verdict5s ?? 'Waiting for live Open-Meteo data to evaluate outdoor safety.';

  const whyVerdict = activePoint
    ? `${
        predominant
          ? `${predominant.chemicalFormula} (${predominant.plainName})`
          : 'Mixed particles'
      } is leading right now, with ${
        activePoint.windSpeed !== null ? `${activePoint.windSpeed.toFixed(1)} km/h wind` : 'light wind'
      } and ${activePoint.humidity !== null ? `${Math.round(activePoint.humidity)}% humidity` : 'moderate humidity'}.`
    : 'Loading pollutant and weather clues…';

  const nextVerdict = (() => {
    if (!dataset || !activePoint) return 'Loading 72-hour forecast…';
    const next24 = dataset.hourly[Math.min(dataset.hourly.length - 1, dataset.currentIndex + 24)];
    const curAqi = dataset.hourly[dataset.currentIndex]?.aqiResult.aqi ?? 0;
    const futAqi = next24?.aqiResult.aqi ?? curAqi;
    const diff = futAqi - curAqi;
    if (Math.abs(diff) <= 12) {
      return `Air stays fairly steady over the next 24 hours (around AQI ${futAqi}).`;
    }
    if (diff < 0) {
      return `Air is expected to improve by ~${Math.abs(diff)} AQI points over the next 24 hours (to ${futAqi}).`;
    }
    return `Pollution may rise by ~${diff} AQI points over the next 24 hours (reaching ${futAqi}).`;
  })();

  const fetchedTimeFormatted = dataset
    ? new Date(dataset.fetchedAtIso).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-skybg text-ink transition-colors duration-300">
        {/* Compact Utility Header */}
        <header className="sticky top-0 z-40 glass-panel rounded-none border-x-0 border-t-0">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#059669]/15 border border-[#059669]/40 flex items-center justify-center text-[#059669] dark:text-[#3EF2B5]">
                <Wind className="w-4 h-4" />
              </div>
              <div>
                <span className="font-display font-bold text-base sm:text-lg tracking-tight text-ink">
                  {t.appName}
                </span>
                <span className="hidden sm:inline-block ml-2 text-xs text-[#0284C7] dark:text-[#4CC9F0]">
                  {t.tagline}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Theme Switcher (Light default) */}
              <button
                type="button"
                onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
                aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-subcard border border-subtle text-xs font-semibold text-ink hover:border-[#0284C7] transition-colors"
              >
                {theme === 'light' ? (
                  <>
                    <Moon className="w-3.5 h-3.5 text-[#0284C7]" />
                    <span className="hidden md:inline">Dark</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5 text-[#FACC15]" />
                    <span className="hidden md:inline">Light</span>
                  </>
                )}
              </button>

              {/* Language Switcher with shared smooth layoutId pill */}
              <div
                className="inline-flex items-center rounded-xl bg-subcard border border-subtle p-0.5"
                role="group"
                aria-label="Language switcher"
              >
                <Languages className="w-3.5 h-3.5 text-muted mx-1.5" aria-hidden="true" />
                {(
                  [
                    { code: 'en', label: 'EN' },
                    { code: 'hi', label: 'हिं' },
                    { code: 'mr', label: 'मर' },
                  ] as const
                ).map((item) => {
                  const active = lang === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setLang(item.code)}
                      aria-pressed={active}
                      className={`relative px-2 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                        active ? 'text-white' : 'text-muted hover:text-ink'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="lang-pill"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          className="absolute inset-0 rounded-lg bg-[#059669]"
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setTourOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#059669]/12 border border-[#059669]/40 text-xs font-semibold text-[#059669] dark:text-[#3EF2B5] hover:bg-[#059669]/20 transition-colors"
              >
                <PlayCircle className="w-3.5 h-3.5" />
                <span>{t.judgeTourBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => setHowOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-subcard border border-subtle text-xs font-medium text-ink hover:border-[#0284C7]/50 transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#4CC9F0]" />
                <span>{t.howItWorksBtn}</span>
              </button>

              {dataset && activePoint && (
                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-subcard border border-subtle text-xs font-medium text-ink hover:border-[#059669]/50 transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#059669] dark:text-[#3EF2B5]" />
                  <span className="hidden sm:inline">{t.shareCardBtn}</span>
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6">
          {/* Offline / Error Banner */}
          {(isOffline || (error && dataset)) && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              role="alert"
              className="rounded-2xl bg-[#E14B32]/12 border border-[#E14B32]/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
            >
              <div className="flex items-center gap-2.5">
                {isOffline ? (
                  <WifiOff className="w-4 h-4 text-[#E14B32] shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-[#E14B32] shrink-0" />
                )}
                <span>
                  {isOffline
                    ? 'You are offline. AirAware never invents data—reconnect to refresh.'
                    : error}
                </span>
              </div>
              <button
                type="button"
                onClick={() => loadCity(city)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-panel text-xs font-semibold hover:border-[#059669]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </motion.div>
          )}

          {/* City Search + Quick Location + Google Maps Bar */}
          <section aria-label="Choose location" className="space-y-2.5" ref={searchBoxRef}>
            <div className="flex flex-col md:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onFocus={() => results.length > 0 && setDropdownOpen(true)}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  aria-label="Search city"
                  className="w-full pl-11 pr-4 py-2.5 rounded-2xl glass-panel text-ink placeholder:opacity-55 focus:outline-none focus:border-[#059669] text-sm"
                />

                <AnimatePresence>
                  {dropdownOpen && (results.length > 0 || searching || searchError) && (
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.98 }}
                      transition={{ duration: 0.16 }}
                      role="listbox"
                      aria-label="City search results"
                      className="absolute left-0 right-0 mt-2 z-30 rounded-2xl glass-panel-elevated shadow-2xl overflow-hidden max-h-72 overflow-y-auto dark-scrollbar"
                    >
                      {searching && (
                        <div className="px-4 py-3 text-xs text-muted">
                          Searching Open-Meteo geocoding…
                        </div>
                      )}
                      {searchError && (
                        <div className="px-4 py-3 text-xs text-[#E14B32]">{searchError}</div>
                      )}
                      {!searching &&
                        results.map((item, idx) => (
                          <button
                            key={`${item.name}-${item.latitude}-${item.longitude}-${idx}`}
                            type="button"
                            onClick={() => {
                              setCity(item);
                              setQuery('');
                              setDropdownOpen(false);
                            }}
                            className="w-full text-left px-4 py-2.5 hover:bg-[#059669]/10 transition-colors flex items-center justify-between gap-3 border-b border-subtle last:border-0"
                          >
                            <span className="text-sm font-medium text-ink">
                              {item.name}
                              {item.admin1 ? (
                                <span className="text-muted font-normal">, {item.admin1}</span>
                              ) : null}
                            </span>
                            <span className="text-xs text-[#0284C7] dark:text-[#4CC9F0] shrink-0">
                              {item.country}
                            </span>
                          </button>
                        ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  disabled={locating}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl glass-panel border-[#0284C7]/35 text-[#0284C7] dark:text-[#4CC9F0] hover:border-[#0284C7] transition-colors text-xs sm:text-sm font-medium disabled:opacity-60"
                >
                  <LocateFixed className={`w-4 h-4 ${locating ? 'animate-spin' : ''}`} />
                  <span>{locating ? t.locating : t.useMyLocation}</span>
                </button>

                <a
                  href={getGoogleMapsUrl(city.latitude, city.longitude, city.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl glass-panel text-ink hover:border-[#059669] transition-colors text-xs sm:text-sm font-medium"
                >
                  <span>{t.openGoogleMaps}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#059669] dark:text-[#3EF2B5]" />
                </a>
              </div>
            </div>

            {geoError && (
              <p role="alert" className="text-xs text-[#E14B32]">
                {geoError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_CITIES.map((qc) => {
                const active = qc.name === city.name;
                return (
                  <button
                    key={qc.name}
                    type="button"
                    onClick={() => setCity(qc)}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${
                      active
                        ? 'bg-[#059669] text-white border-[#059669] shadow-sm'
                        : 'bg-subcard border-subtle text-muted hover:text-ink'
                    }`}
                  >
                    {qc.name}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Initial Loading State */}
          {loading && !dataset && (
            <GlassPanel className="p-8 sm:p-12 space-y-5">
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-[#059669]">
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Opening The Air Window for {city.name}…</span>
              </div>
              <div className="h-12 w-2/3 rounded-xl bg-subcard animate-pulse" />
              <div className="h-5 w-1/2 rounded-lg bg-subcard animate-pulse" />
            </GlassPanel>
          )}

          {/* Initial Error / Offline State */}
          {!loading && !dataset && error && (
            <GlassPanel elevated className="p-8 sm:p-10 max-w-2xl mx-auto text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#E14B32]/15 text-[#E14B32] flex items-center justify-center mx-auto">
                {isOffline ? <WifiOff className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
              </div>
              <h1 className="font-display text-2xl font-bold">
                {isOffline ? 'No Internet Connection' : 'Unable to Load Live Air Data'}
              </h1>
              <p className="text-sm text-muted">{error}</p>
              <button
                type="button"
                onClick={() => loadCity(city)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#059669] text-white font-display font-semibold text-sm"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry Live Fetch</span>
              </button>
            </GlassPanel>
          )}

          {/* THE AIR WINDOW */}
          {dataset && activePoint && (
            <>
              <motion.section
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 220, damping: 26 }}
                aria-label="The Air Window"
                className="relative rounded-[2rem] border border-subtle overflow-hidden shadow-2xl min-h-[430px]"
              >
                <AirWindowCanvas
                  aqi={aqi}
                  windSpeed={activePoint.windSpeed}
                  windDirection={activePoint.windDirection}
                  localHour={windowLocalHour}
                  theme={theme}
                />

                {/* Adaptive Window Frost Overlay for crisp legibility in Light & Dark modes */}
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 pointer-events-none transition-colors duration-500 ${
                    theme === 'light'
                      ? 'bg-gradient-to-r from-[#F7FBFE]/88 via-[#F7FBFE]/52 to-[#F7FBFE]/42'
                      : 'bg-gradient-to-r from-[#07131F]/84 via-[#07131F]/48 to-[#07131F]/62'
                  }`}
                />

                <div className="relative z-10 p-5 sm:p-8 lg:p-10 flex flex-col justify-between gap-6 min-h-[430px]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass-panel text-xs font-semibold text-[#059669] dark:text-[#3EF2B5]">
                        <MapPin className="w-3.5 h-3.5" />
                        {city.name}
                        {city.admin1 ? `, ${city.admin1}` : ''}
                      </span>

                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass-panel text-[11px] font-medium text-[#0284C7] dark:text-[#4CC9F0]">
                        {currentDialOffset > 0
                          ? `${t.provenanceModelled} · Forecast`
                          : t.provenanceModelled}
                      </span>

                      {closestMeasuredStation && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#059669]/15 border border-[#059669]/40 text-[11px] font-semibold text-[#059669] dark:text-[#3EF2B5]">
                          <RadioTower className="w-3 h-3" />
                          {t.provenanceMeasured}: {closestMeasuredStation.stationAqi} AQI (
                          {closestMeasuredStation.stationName.split(',')[0]})
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-ink/80 glass-panel px-3 py-1 rounded-full">
                      {t.lastUpdated}: {fetchedTimeFormatted} ·{' '}
                      {formatCityTime(activePoint.epochSec, dataset.utcOffsetSeconds, {
                        includeDay: true,
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    <div className="lg:col-span-7 space-y-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <div
                          className="px-4 py-2 rounded-2xl border flex items-baseline gap-2.5 glass-panel-elevated"
                          style={{ borderColor: `${aqiColor}aa` }}
                        >
                          <motion.span
                            key={aqi}
                            initial={{ scale: 0.94, opacity: 0.7 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ duration: 0.25 }}
                            className="font-display text-4xl sm:text-5xl font-bold tabular-nums leading-none"
                            style={{ color: aqiColor }}
                          >
                            {aqi !== null ? aqi : '—'}
                          </motion.span>
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                            CPCB AQI
                          </span>
                        </div>

                        <span
                          className="px-3.5 py-1.5 rounded-full font-display font-bold text-xs sm:text-sm uppercase tracking-wide shadow-sm"
                          style={{
                            backgroundColor: aqiColor,
                            color: category?.textColor ?? '#07131F',
                          }}
                        >
                          {catTranslation?.label ?? category?.name ?? 'Unavailable'}
                        </span>
                      </div>

                      <div className="space-y-2">
                        <div className="text-xs uppercase tracking-wider text-[#059669] dark:text-[#3EF2B5] font-semibold">
                          {t.verdictLabel}
                        </div>
                        <AnimatePresence mode="wait">
                          <motion.h1
                            key={`${lang}-${category?.name}`}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.2 }}
                            className="font-display text-2xl sm:text-4xl font-bold leading-tight text-ink"
                          >
                            {catTranslation?.verdict5s ?? category?.goOutsideVerdict}
                          </motion.h1>
                        </AnimatePresence>
                        <p className="text-xs sm:text-sm text-ink/85">
                          {catTranslation?.tip}
                          <TermExplainer term="AQI" explanation={t.aqiMeaningShort} />
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2.5 pt-1">
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl glass-panel text-xs">
                          <Compass className="w-3.5 h-3.5 text-[#E14B32] dark:text-[#FF7A66]" />
                          <span className="text-muted">{t.mainPollutantLabel}:</span>
                          <strong className="text-ink">
                            {predominant
                              ? `${predominant.chemicalFormula} (${predominant.plainName})`
                              : '—'}
                          </strong>
                        </div>
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl glass-panel text-xs tabular-nums">
                          <Wind className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#4CC9F0]" />
                          <span>
                            {activePoint.windSpeed !== null
                              ? `${activePoint.windSpeed.toFixed(1)} km/h`
                              : '—'}
                          </span>
                        </div>
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl glass-panel text-xs tabular-nums">
                          <Droplets className="w-3.5 h-3.5 text-[#059669] dark:text-[#3EF2B5]" />
                          <span>
                            {activePoint.humidity !== null
                              ? `${Math.round(activePoint.humidity)}%`
                              : '—'}
                          </span>
                        </div>
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl glass-panel text-xs tabular-nums">
                          <Thermometer className="w-3.5 h-3.5 text-[#E14B32] dark:text-[#FF7A66]" />
                          <span>
                            {activePoint.temperature !== null
                              ? `${activePoint.temperature.toFixed(1)}°C`
                              : '—'}
                          </span>
                        </div>
                      </div>

                      <div className="text-[11px] text-ink/70">
                        {activePoint.aqiResult.validityNote}
                      </div>
                    </div>

                    <div className="lg:col-span-5 flex justify-center lg:justify-end">
                      <CircularTimeDial
                        offsetHours={currentDialOffset}
                        minOffset={minDialOffset}
                        maxOffset={maxDialOffset}
                        activeEpochSec={activePoint.epochSec}
                        utcOffsetSeconds={dataset.utcOffsetSeconds}
                        aqi={aqi}
                        aqiColor={aqiColor}
                        title={t.timeDialTitle}
                        nowLabel={t.timeNow}
                        onChangeOffset={setDialOffset}
                      />
                    </div>
                  </div>
                </div>
              </motion.section>

              {/* THREE PLAIN-QUESTION NAVIGATION */}
              <nav aria-label="Three main air questions" className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(
                  [
                    { key: 'outside', title: t.qOutside, sub: t.qOutsideSub },
                    { key: 'why', title: t.qWhy, sub: t.qWhySub },
                    { key: 'next', title: t.qNext, sub: t.qNextSub },
                  ] as const
                ).map((q) => {
                  const isActive = activeQuestion === q.key;
                  return (
                    <motion.button
                      key={q.key}
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => setActiveQuestion(q.key)}
                      aria-expanded={isActive}
                      className={`relative text-left p-4 sm:p-5 rounded-3xl border transition-colors flex items-center justify-between gap-3 ${
                        isActive
                          ? 'glass-panel-elevated border-[#059669] shadow-lg'
                          : 'glass-panel border-subtle opacity-85 hover:opacity-100'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="question-active-ring"
                          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                          className="absolute inset-0 rounded-3xl ring-2 ring-[#059669]/45 pointer-events-none"
                        />
                      )}
                      <div>
                        <div className="font-display text-base sm:text-lg font-bold text-ink">
                          {q.title}
                        </div>
                        <div className="text-xs text-muted mt-0.5">{q.sub}</div>
                      </div>
                      <ChevronDown
                        className={`w-5 h-5 shrink-0 transition-transform duration-300 ${
                          isActive ? 'rotate-180 text-[#059669]' : 'text-muted'
                        }`}
                      />
                    </motion.button>
                  );
                })}
              </nav>

              {/* SMOOTH QUESTION ANSWER PANELS */}
              <AnimatePresence mode="wait">
                {activeQuestion === 'outside' && (
                  <motion.section
                    key="panel-outside"
                    initial={{ opacity: 0, y: 14, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                    aria-label={t.qOutside}
                    className="glass-panel-elevated rounded-3xl p-5 sm:p-7 space-y-6"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-subtle">
                      <div className="space-y-1">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#059669] dark:text-[#3EF2B5]">
                          {t.qOutside}
                        </span>
                        <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
                          {outsideVerdict}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShareOpen(true)}
                        className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2 rounded-xl bg-[#059669] text-white font-display font-semibold text-xs hover:brightness-105 shrink-0"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>{t.shareCardBtn}</span>
                      </button>
                    </div>

                    <ActivityPlanner
                      hourly={dataset.hourly}
                      currentIndex={dataset.currentIndex}
                      utcOffsetSeconds={dataset.utcOffsetSeconds}
                      onJumpToIndex={(idx) => setSelectedIndex(idx)}
                    />

                    <div>
                      <button
                        type="button"
                        onClick={() => setOutsideDetailsOpen((o) => !o)}
                        aria-expanded={outsideDetailsOpen}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-subcard border border-subtle text-xs font-semibold text-[#0284C7] dark:text-[#4CC9F0] hover:border-[#0284C7]"
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-300 ${
                            outsideDetailsOpen ? 'rotate-180' : ''
                          }`}
                        />
                        <span>
                          {outsideDetailsOpen
                            ? 'Hide Health Shield, Breath Meter & Actions'
                            : `${t.detailsOnTap}: Health Shield, Breath Meter & Actions`}
                        </span>
                      </button>

                      <AnimatePresence>
                        {outsideDetailsOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.28 }}
                            className="overflow-hidden mt-4 space-y-4"
                          >
                            <HealthShieldSection
                              categoryName={category?.name ?? 'Moderate'}
                              categoryColor={aqiColor}
                              aqi={aqi}
                            />
                            <BreathMeterSection
                              pm25Averaged={activePoint.aqiResult.readings.pm2_5.averagedValue}
                              pm25Hourly={activePoint.pm2_5}
                            />
                            <ActionsSection
                              predominantPollutant={activePoint.aqiResult.predominantPollutant}
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.section>
                )}

                {activeQuestion === 'why' && (
                  <motion.section
                    key="panel-why"
                    initial={{ opacity: 0, y: 14, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                    aria-label={t.qWhy}
                    className="glass-panel-elevated rounded-3xl p-5 sm:p-7 space-y-6"
                  >
                    <div className="pb-5 border-b border-subtle space-y-1">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#E14B32] dark:text-[#FF7A66]">
                        {t.qWhy}
                      </span>
                      <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
                        {whyVerdict}
                      </h2>
                    </div>

                    <PollutantLabSection aqiResult={activePoint.aqiResult} />

                    <div>
                      <button
                        type="button"
                        onClick={() => setWhyDetailsOpen((o) => !o)}
                        aria-expanded={whyDetailsOpen}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-subcard border border-subtle text-xs font-semibold text-[#0284C7] dark:text-[#4CC9F0] hover:border-[#0284C7]"
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-300 ${
                            whyDetailsOpen ? 'rotate-180' : ''
                          }`}
                        />
                        <span>
                          {whyDetailsOpen
                            ? 'Hide Weather Clues & CPCB Ground Stations'
                            : `${t.detailsOnTap}: Weather Clues & Measured CPCB Stations`}
                        </span>
                      </button>

                      <AnimatePresence>
                        {whyDetailsOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.28 }}
                            className="overflow-hidden mt-5 space-y-6"
                          >
                            <WhyPollutedSection
                              activePoint={activePoint}
                              utcOffsetSeconds={dataset.utcOffsetSeconds}
                            />
                            <CpcbStationPanel
                              cityName={city.name}
                              latitude={city.latitude}
                              longitude={city.longitude}
                              modelledAqi={aqi}
                              onStationsLoaded={setCpcbStations}
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.section>
                )}

                {activeQuestion === 'next' && (
                  <motion.section
                    key="panel-next"
                    initial={{ opacity: 0, y: 14, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.99 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                    aria-label={t.qNext}
                    className="glass-panel-elevated rounded-3xl p-5 sm:p-7 space-y-6"
                  >
                    <div className="pb-5 border-b border-subtle space-y-1">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#0284C7] dark:text-[#4CC9F0]">
                        {t.qNext}
                      </span>
                      <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
                        {nextVerdict}
                      </h2>
                    </div>

                    <ForecastSection
                      hourly={dataset.hourly}
                      currentIndex={dataset.currentIndex}
                      selectedIndex={selectedIndex}
                      utcOffsetSeconds={dataset.utcOffsetSeconds}
                      onSelectIndex={setSelectedIndex}
                    />

                    <div>
                      <button
                        type="button"
                        onClick={() => setNextDetailsOpen((o) => !o)}
                        aria-expanded={nextDetailsOpen}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-subcard border border-subtle text-xs font-semibold text-[#0284C7] dark:text-[#4CC9F0] hover:border-[#0284C7]"
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-300 ${
                            nextDetailsOpen ? 'rotate-180' : ''
                          }`}
                        />
                        <span>
                          {nextDetailsOpen
                            ? 'Hide 48h Backtest, City Duel & India Map'
                            : `${t.detailsOnTap}: 48h Backtest vs Yesterday, City Duel & Map`}
                        </span>
                      </button>

                      <AnimatePresence>
                        {nextDetailsOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.28 }}
                            className="overflow-hidden mt-5 space-y-6"
                          >
                            <PredictionSection
                              hourly={dataset.hourly}
                              currentIndex={dataset.currentIndex}
                              utcOffsetSeconds={dataset.utcOffsetSeconds}
                            />
                            <CityDuel primaryDataset={dataset} />
                            <CityMapSection
                              activeCityName={dataset.city.name}
                              onSelectCity={(nextCity) => setCity(nextCity)}
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.section>
                )}
              </AnimatePresence>

              {/* ASK AIRAWARE (Gemini via Firebase AI Logic + App Check) */}
              <AskAirAware
                city={dataset.city}
                activePoint={activePoint}
                dialOffsetHours={currentDialOffset}
                utcOffsetSeconds={dataset.utcOffsetSeconds}
                fetchedAtIso={dataset.fetchedAtIso}
                verdict5s={outsideVerdict}
                language={lang}
                backtestReport={backtestReport}
                measuredStations={cpcbStations}
              />

              {/* SUSTAINABILITY IMPACT (UN SDG 3, 11, 13) */}
              <SustainabilitySection />
            </>
          )}
        </main>

        <footer className="border-t border-subtle glass-panel rounded-none border-x-0 border-b-0 mt-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-muted">
            <div className="space-y-1">
              <div className="font-display font-semibold text-ink">
                AirAware · The Air Window
              </div>
              <div>
                Modelled: Open-Meteo (CAMS) &amp; Weather · AI: Gemini via Firebase AI Logic + App
                Check · Optional Measured: data.gov.in CPCB · Maps: OpenStreetMap &amp; Google Maps
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setHowOpen(true)}
                className="text-[#0284C7] dark:text-[#4CC9F0] hover:underline"
              >
                {t.howItWorksBtn}
              </button>
              <button
                type="button"
                onClick={() => setTourOpen(true)}
                className="text-[#059669] dark:text-[#3EF2B5] hover:underline"
              >
                {t.judgeTourBtn}
              </button>
            </div>
          </div>
        </footer>

        {dataset && activePoint && (
          <ShareCardModal
            open={shareOpen}
            onClose={() => setShareOpen(false)}
            city={dataset.city}
            point={activePoint}
            utcOffsetSeconds={dataset.utcOffsetSeconds}
            verdict5s={outsideVerdict}
          />
        )}

        <JudgeTourModal
          open={tourOpen}
          onClose={() => setTourOpen(false)}
          onNavigateQuestion={(q) => {
            setActiveQuestion(q);
            if (q === 'why') setWhyDetailsOpen(true);
            if (q === 'next') setNextDetailsOpen(true);
          }}
          onScrubOffset={setDialOffset}
        />

        <HowItWorksModal open={howOpen} onClose={() => setHowOpen(false)} />
      </div>
    </MotionConfig>
  );
}

export default App;
