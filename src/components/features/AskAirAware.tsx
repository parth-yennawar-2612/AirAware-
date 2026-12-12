import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Send, ShieldCheck, Sparkles } from 'lucide-react';
import type { CityLocation, HourlyDataPoint } from '../../lib/api';
import { formatCityTime } from '../../lib/api';
import { CPCB_POLLUTANTS, POLLUTANT_ORDER } from '../../lib/aqi';
import type { CpcbStationReading } from '../../lib/cpcbStations';
import type { Language } from '../../lib/i18n';
import {
  askAirAwareGemini,
  isFirebaseAiConfigured,
  type OnScreenAirSnapshot,
} from '../../lib/firebaseAi';
import type { PredictionReport } from '../../lib/prediction';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
}

interface AskAirAwareProps {
  city: CityLocation;
  activePoint: HourlyDataPoint;
  dialOffsetHours: number;
  utcOffsetSeconds: number;
  fetchedAtIso: string;
  verdict5s: string;
  language: Language;
  backtestReport: PredictionReport;
  measuredStations: CpcbStationReading[];
}

const SUGGESTED_QUESTIONS: Record<Language, string[]> = {
  en: [
    'Is it safe for a child to play outside right now?',
    'What is the main pollutant and what does it mean?',
    'Is this number measured by a ground station or modelled?',
  ],
  hi: [
    'क्या अभी बच्चों का बाहर खेलना सुरक्षित है?',
    'अभी हवा में मुख्य प्रदूषक क्या है?',
    'क्या यह डेटा स्टेशन से मापा गया है या मॉडल का अनुमान है?',
  ],
  mr: [
    'सध्या मुलांनी बाहेर खेळणे सुरक्षित आहे का?',
    'हवेतील मुख्य प्रदूषक कोणता आहे आणि त्याचा अर्थ काय?',
    'हा डेटा स्टेशनने मोजलेला आहे की मॉडेलचा अंदाज आहे?',
  ],
};

export function AskAirAware({
  city,
  activePoint,
  dialOffsetHours,
  utcOffsetSeconds,
  fetchedAtIso,
  verdict5s,
  language,
  backtestReport,
  measuredStations,
}: AskAirAwareProps) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);

  const configured = isFirebaseAiConfigured();

  const snapshot = useMemo<OnScreenAirSnapshot>(() => {
    const pm25 = activePoint.aqiResult.readings.pm2_5.averagedValue ?? activePoint.pm2_5;
    const predominant = activePoint.aqiResult.predominantPollutant
      ? CPCB_POLLUTANTS[activePoint.aqiResult.predominantPollutant]
      : null;

    return {
      city: city.name,
      country: city.country,
      coordinates: { latitude: city.latitude, longitude: city.longitude },
      viewingTimeLabel: formatCityTime(activePoint.epochSec, utcOffsetSeconds, {
        includeDay: true,
      }),
      dialOffsetHours,
      lastUpdated: new Date(fetchedAtIso).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      dataProvenance: dialOffsetHours > 0 ? 'Modelled Forecast (Open-Meteo CAMS)' : 'Modelled (Open-Meteo CAMS)',
      cpcbAqi: activePoint.aqiResult.aqi,
      category: activePoint.aqiResult.category?.name ?? 'Unavailable',
      verdict5s,
      mainPollutant: predominant ? `${predominant.chemicalFormula} (${predominant.plainName})` : null,
      cpcbValidityNote: activePoint.aqiResult.validityNote,
      weather: {
        windSpeedKmh:
          activePoint.windSpeed !== null ? Number(activePoint.windSpeed.toFixed(1)) : null,
        humidityPct:
          activePoint.humidity !== null ? Math.round(activePoint.humidity) : null,
        temperatureC:
          activePoint.temperature !== null ? Number(activePoint.temperature.toFixed(1)) : null,
      },
      pollutants: POLLUTANT_ORDER.map((id) => {
        const r = activePoint.aqiResult.readings[id];
        return {
          formula: r.chemicalFormula,
          name: r.plainName,
          averagedValue:
            r.averagedValue !== null
              ? `${r.averagedValue.toFixed(id === 'co' ? 2 : 1)} ${r.unit}`
              : 'Unavailable',
          hourlyValue:
            r.instantValue !== null
              ? `${r.instantValue.toFixed(id === 'co' ? 2 : 1)} ${r.unit}`
              : 'Unavailable',
          averagingHours: r.averagingHours,
          subIndex: r.subIndex,
        };
      }),
      breathMeterCigarettesPerDay: pm25 !== null ? `~${(pm25 / 22).toFixed(1)}` : null,
      backtestSummary: {
        ridgeMaeUgM3: backtestReport.mae,
        yesterdayBaselineMaeUgM3: backtestReport.yesterdayBaselineMae,
        beatsYesterday: backtestReport.beatsYesterday,
      },
      measuredCpcbStations: measuredStations.map((s) => ({
        stationName: s.stationName,
        stationAqi: s.stationAqi,
        lastUpdate: s.lastUpdate,
      })),
    };
  }, [
    city,
    activePoint,
    dialOffsetHours,
    utcOffsetSeconds,
    fetchedAtIso,
    verdict5s,
    backtestReport,
    measuredStations,
  ]);

  const sendQuestion = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const answer = await askAirAwareGemini(trimmed, snapshot, language);
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: answer },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'error',
          text:
            err instanceof Error
              ? err.message
              : 'Ask AirAware could not reach Gemini via Firebase AI Logic.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section aria-label="Ask AirAware Gemini Assistant" className="glass-panel-elevated rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-[#0284C7]/15 border border-[#0284C7]/35 flex items-center justify-center text-[#0284C7] dark:text-[#4CC9F0]">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold">Ask AirAware</h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#059669]/15 text-[#059669] dark:text-[#3EF2B5] border border-[#059669]/30">
                <ShieldCheck className="w-3 h-3" />
                Gemini · Firebase AI Logic + App Check
              </span>
            </div>
            <p className="text-xs text-muted">
              Explains only the data shown on screen right now in English, हिन्दी, or मराठी.
            </p>
          </div>
        </div>
      </div>

      {!configured && (
        <div
          role="status"
          className="rounded-2xl bg-[#E14B32]/10 border border-[#E14B32]/30 px-4 py-3 text-xs leading-relaxed"
        >
          <strong>Firebase AI Logic + App Check pending configuration:</strong> Set{' '}
          <code>VITE_FIREBASE_*</code> and <code>VITE_FIREBASE_RECAPTCHA_SITE_KEY</code> in{' '}
          <code>.env.local</code> after linking your Firebase project (zero Gemini API key is ever
          stored in code).
        </div>
      )}

      {/* Quick question chips */}
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_QUESTIONS[language].map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendQuestion(q)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-subcard border border-subtle hover:border-[#0284C7] transition-colors text-left"
          >
            <Sparkles className="w-3 h-3 text-[#0284C7] shrink-0" />
            <span>{q}</span>
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <AnimatePresence initial={false}>
        {messages.length > 0 && (
          <div className="space-y-2.5 max-h-72 overflow-y-auto dark-scrollbar pr-1">
            {messages.map((m) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[#0284C7]/12 border border-[#0284C7]/30 ml-auto max-w-[88%]'
                    : m.role === 'error'
                      ? 'bg-[#E14B32]/12 border border-[#E14B32]/35 text-[#E14B32]'
                      : 'bg-subcard border border-subtle mr-auto max-w-[92%]'
                }`}
              >
                <div className="text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1">
                  {m.role === 'user' ? 'You' : m.role === 'error' ? 'Status' : 'Ask AirAware'}
                </div>
                <p className="whitespace-pre-line">{m.text}</p>
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Prompt Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion(input);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            language === 'hi'
              ? 'स्क्रीन पर दिख रहे डेटा के बारे में पूछें...'
              : language === 'mr'
                ? 'स्क्रीनवरील हवेच्या डेटाबद्दल विचारा...'
                : 'Ask about the air data on screen right now...'
          }
          aria-label="Ask AirAware question"
          className="flex-1 px-4 py-2.5 rounded-2xl bg-subcard border border-subtle text-sm placeholder:opacity-55 focus:outline-none focus:border-[#0284C7]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#059669] text-white font-display font-semibold text-xs hover:brightness-105 transition disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{loading ? 'Thinking…' : 'Ask'}</span>
        </button>
      </form>
    </section>
  );
}
