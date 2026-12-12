# AirAware — *The Air Window*

AirAware is a responsive, zero-backend web application that helps people understand, monitor, and forecast air pollution in plain language using real-time atmospheric data, **CPCB Indian National AQI** calculations, and **Gemini via Firebase AI Logic**.

---

## Problem

Air-quality dashboards often show intimidating tables, raw units (`µg/m³`, `mg/m³`), and unexplained index numbers without answering what everyday people actually need to know: *"Can I go outside right now?"*, *"Why is the air like this?"*, and *"When will it clear up?"* Worse, many apps blur modelled estimates with ground-station measurements or omit forecast accuracy checks.

## Solution

**AirAware** turns the interface into **"The Air Window"**:
- An illustrated city skyline canvas where distant buildings visibly dissolve into haze as CPCB AQI worsens, driven by live wind speed, wind direction, and time of day.
- A **5-second plain-language verdict** in **English, Hindi (हिन्दी), and Marathi (मराठी)**, backed by three human questions instead of a generic card grid.
- A **Circular Time Dial (`-24h` to `+72h`)** that moves the entire skyline, haze, and health verdicts across past hours and future forecasts.
- Honest **data provenance badges** distinguishing **Modelled (Open-Meteo CAMS)**, **Predicted (In-Browser Ridge Regression)**, and **Measured (optional `data.gov.in` CPCB ground stations)**.

---

## Live Link

- **Firebase Hosting URL:** *Pending your Firebase project deployment — run `firebase login`, `firebase use --add`, and `firebase deploy --only hosting` using the included [`firebase.json`](firebase.json) (configured with SPA rewrites so page refreshes work without login).*

---

## Key Features

- **The Air Window & Circular Time Dial (`-24h` to `+72h`)**: Interactive city skyline + haze simulation synchronized with a draggable circular timeline and play/pause scrub.
- **3 Plain-Question Navigation**:
  1. **"Can I go outside?"** — 1-line verdict + **Activity Planner** (*Walking*, *Cycling*, *School Run* best 2-hour window), plus expandable **Health Shield** (*Child*, *Adult*, *Elderly*, *Asthma*, *Outdoor Worker*), **Breath Meter** (`PM₂.₅ / 22` cigarette equivalence), and **What Can I Do?**.
  2. **"Why is the air like this?"** — 1-line cause verdict + **Pollutant Lab** (animated interactive particles for `PM₂.₅`, `PM₁₀`, `NO₂`, `SO₂`, `O₃`, `CO`), plus expandable meteorological/ratio clues and optional **CPCB Ground Stations (`data.gov.in`)**.
  3. **"What happens next?"** — 1-line 24h outlook + **72-Hour Forecast**, plus expandable **48h Unseen Backtest vs. "Same as Yesterday"**, **City Duel** (side-by-side 2-city comparison), and **India City Map** with **Google Maps** links.
- **Ask AirAware (Gemini Assistant)**: Grounded strictly to on-screen data in English, Hindi, or Marathi via **Firebase AI Logic** + **Firebase App Check** (zero Gemini API key in code).
- **Light Theme Default + Dark Mode Toggle**: Sunlit daylight palette by default with smooth Framer Motion transitions (`MotionConfig reducedMotion="user"`).
- **Downloadable "Today's Air" Share Card**: Exports a PNG summary card directly from HTML5 `<canvas>`.
- **30-Second Judge Tour & How It Works Modal**: Built-in guided walkthrough and transparent methodology page.

---

## Screenshots

*(Add live screenshots into a `docs/screenshots/` folder after deploying to Firebase Hosting and link them here, e.g., `![Air Window Daylight View](docs/screenshots/air-window-light.png)`.)*

---

## Tech Stack & Google Tools Used

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts, Leaflet, Lucide Icons, Vitest
- **Google Tools Used:**
  - **Firebase Hosting** (`firebase.json` SPA routing, no login required)
  - **Firebase AI Logic (`firebase/ai` — `getAI`, `GoogleAIBackend`, `gemini-2.5-flash`)** for *Ask AirAware* without exposing a Gemini API key in client code
  - **Firebase App Check (`firebase/app-check` — reCAPTCHA v3 / Enterprise)** protecting Firebase AI Logic requests
  - **Google Fonts** (`Space Grotesk`, `Inter`, and `Noto Sans Devanagari` for Hindi/Marathi)
  - **Google Maps** direct coordinate links (`google.com/maps/search/?api=1&query=...`) for active cities, City Duel, map popups, and CPCB stations

---

## How Antigravity Was Used

During development of AirAware in this workspace, Antigravity was used as an engineering and QA assistant:
1. **Architecture & CPCB Implementation:** Built the React + Vite + TypeScript codebase, CPCB Indian National AQI breakpoint engine (`src/lib/aqi.ts`), Open-Meteo client (`src/lib/api.ts`), and in-browser Ridge Regression backtest (`src/lib/prediction.ts`).
2. **Documentation Verification & Bug Fixes:** Checked official `data.gov.in` resource `3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69` rules (ensuring `pollutant_avg` is parsed as a 0–500 CPCB sub-index, never a raw concentration) and official `firebase/ai` + `firebase/app-check` web SDK docs. Fixed CARTO basemap watermark tiles by switching Leaflet to OpenStreetMap tiles, fixed chart X-axis label collisions on `390px` mobile screens, and eliminated CPCB boundary rounding leakage (e.g., `30.1 µg/m³` PM₂.₅ strictly mapping to `51 Satisfactory`).
3. **Testing:** Wrote and ran 9 Vitest unit tests (`aqi.test.ts`, `cpcbStations.test.ts`, `prediction.test.ts`), verified TypeScript + Vite production builds, and tested the live UI in a browser at `1440×900` and `390×844` while cross-checking New Delhi, Mumbai, and Bengaluru values against Open-Meteo's raw API response.

---

## Data Sources

- **Open-Meteo Air Quality API (Copernicus CAMS):** Hourly `PM₂.₅`, `PM₁₀`, `NO₂`, `SO₂`, `O₃`, and `CO` (5 past days + 4 forecast days; CO converted from `µg/m³` to `mg/m³` via `÷ 1,000`).
- **Open-Meteo Weather & Geocoding APIs:** `temperature_2m`, `relative_humidity_2m`, `wind_speed_10m`, `wind_direction_10m`, and city autocomplete.
- **data.gov.in (Optional User Key):** CPCB Real-Time Air Quality Index (`3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69`) providing station sub-indices.
- **OpenStreetMap & Nominatim:** Map tiles and optional reverse geocoding for *Use my location*.

---

## Prediction Method & Backtest Error

AirAware trains a **7-feature Ridge Regression** (`PM₂.₅(t-1h)`, `PM₂.₅(t-3h)`, `windSpeed`, `humidity`, `temperature`, `sin(hour)`, `cos(hour)`) in the browser on earlier historical days (`days -5` to `-3`), then evaluates **out-of-sample on the unseen last 48 hours** and compares `MAE` and `RMSE` directly against a naive **"Same as Yesterday" (`PM₂.₅(t - 24h)`)** baseline. For example, on a live New Delhi run (`past_days=5`), the regression achieved `9.5 µg/m³` MAE vs. `43.9 µg/m³` for the Same-as-Yesterday baseline (errors update dynamically per city and hour).

---

## Sustainability Impact (UN SDGs)

- **UN SDG 3 (Good Health & Well-Being):** 5-second outdoor verdicts, Activity Planner, Health Shield for vulnerable groups, and Breath Meter awareness.
- **UN SDG 11 (Sustainable Cities & Communities):** City Duel benchmarking, dust-vs-exhaust ratio clues, and CPCB station transparency.
- **UN SDG 13 (Climate Action):** Practical daily actions linking reduced vehicle idling, transit shifts, and zero waste burning to lower black carbon and greenhouse emissions.

---

## Setup Steps

```bash
# 1. Install dependencies
npm install

# 2. Configure Firebase AI Logic + App Check (no Gemini API key needed)
cp .env.example .env.local
# Fill in VITE_FIREBASE_* and VITE_FIREBASE_RECAPTCHA_SITE_KEY

# 3. Run unit tests
npm test

# 4. Run locally
npm run dev

# 5. Build & deploy to Firebase Hosting
npm run build
npx firebase login
npx firebase use --add
npx firebase deploy --only hosting
```

---

## Limitations

- **Modelled vs. Roadside Sensors:** Open-Meteo CAMS provides gridded atmospheric estimates (~11–40 km scale), which can under-estimate localized street traffic or firecracker spikes unless paired with a `data.gov.in` station key.
- **Browser-Direct `data.gov.in` Calls:** Depending on `api.data.gov.in` CORS headers and key validity, browser-direct fetches from local origins may be blocked by CORS.
- **Estimates Clearly Labelled:** Cause factors (*Why Is It Polluted?*) and cigarette equivalents (`PM₂.₅ / 22`, Berkeley Earth 2015) are heuristic estimates, not lab source apportionment or medical advice.
- **Lightweight Regression:** The in-browser linear model cannot anticipate abrupt upwind smoke plumes or sudden emission events.
