import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  ReCaptchaV3Provider,
  type AppCheck,
} from 'firebase/app-check';
import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';
import type { Language } from './i18n';

export interface OnScreenAirSnapshot {
  city: string;
  country: string;
  coordinates: { latitude: number; longitude: number };
  viewingTimeLabel: string;
  dialOffsetHours: number;
  lastUpdated: string;
  dataProvenance: string;
  cpcbAqi: number | null;
  category: string;
  verdict5s: string;
  mainPollutant: string | null;
  cpcbValidityNote: string;
  weather: {
    windSpeedKmh: number | null;
    humidityPct: number | null;
    temperatureC: number | null;
  };
  pollutants: Array<{
    formula: string;
    name: string;
    averagedValue: string;
    hourlyValue: string;
    averagingHours: number;
    subIndex: number | null;
  }>;
  breathMeterCigarettesPerDay: string | null;
  backtestSummary: {
    ridgeMaeUgM3: number | null;
    yesterdayBaselineMaeUgM3: number | null;
    beatsYesterday: boolean | null;
  };
  measuredCpcbStations: Array<{
    stationName: string;
    stationAqi: number | null;
    lastUpdate: string;
  }>;
}

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

const recaptchaSiteKey = import.meta.env.VITE_FIREBASE_RECAPTCHA_SITE_KEY as string | undefined;
const appCheckProviderKind = (
  (import.meta.env.VITE_FIREBASE_APPCHECK_PROVIDER as string | undefined) || 'v3'
).toLowerCase();

export function isFirebaseAiConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.projectId &&
      firebaseConfig.appId &&
      recaptchaSiteKey
  );
}

let cachedApp: FirebaseApp | null = null;
let cachedAppCheck: AppCheck | null = null;

function ensureFirebaseAiClient() {
  if (!isFirebaseAiConfigured()) {
    throw new Error(
      'Firebase AI Logic + App Check is not configured yet. Add VITE_FIREBASE_* and VITE_FIREBASE_RECAPTCHA_SITE_KEY in .env.local.'
    );
  }

  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }

  if (!cachedAppCheck && typeof window !== 'undefined') {
    if (import.meta.env.DEV) {
      // Enable Firebase App Check debug token automatically in local dev mode
      (window as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN =
        true;
    }

    const provider =
      appCheckProviderKind === 'enterprise'
        ? new ReCaptchaEnterpriseProvider(recaptchaSiteKey!)
        : new ReCaptchaV3Provider(recaptchaSiteKey!);

    cachedAppCheck = initializeAppCheck(cachedApp, {
      provider,
      isTokenAutoRefreshEnabled: true,
    });
  }

  return getAI(cachedApp, { backend: new GoogleAIBackend() });
}

const LANG_LABEL: Record<Language, string> = {
  en: 'English',
  hi: 'Hindi (हिन्दी)',
  mr: 'Marathi (मराठी)',
};

export async function askAirAwareGemini(
  question: string,
  snapshot: OnScreenAirSnapshot,
  language: Language
): Promise<string> {
  const ai = ensureFirebaseAiClient();

  const systemInstruction = `You are "Ask AirAware", a friendly, concise air-quality explainer built into AirAware.
STRICT GROUNDING RULES:
1. Answer ONLY using the ON_SCREEN_DATA JSON provided in the user message.
2. Never invent, extrapolate, or cite any pollutant levels, forecasts, stations, health statistics, or city facts that are not explicitly present in ON_SCREEN_DATA.
3. If the user asks about anything missing from ON_SCREEN_DATA (for example, another city not shown, indoor readings, or future days beyond the snapshot), clearly state that this information is not currently shown on screen.
4. Explain technical terms (like PM2.5, AQI, or sub-index) in simple everyday words.
5. Respond in ${LANG_LABEL[language]} unless the user explicitly asks in another language among English, Hindi, or Marathi.
6. Keep answers short (3–5 sentences max) and practical.`;

  const model = getGenerativeModel(ai, {
    model: 'gemini-2.5-flash',
    systemInstruction,
  });

  const prompt = `ON_SCREEN_DATA:
${JSON.stringify(snapshot, null, 2)}

USER_QUESTION:
${question.trim()}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();
  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }
  return text;
}
