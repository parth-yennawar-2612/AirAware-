import type { HourlyDataPoint } from './api';
import { getCityLocalHour } from './api';
import { coUgToMg } from './aqi';

export interface PollutionFactorEstimate {
  id: string;
  title: string;
  signalLabel: string;
  impact: 'increasing' | 'mitigating' | 'neutral';
  /** Strength score 0-100 representing heuristic contribution salience */
  strength: number;
  summary: string;
  evidence: string;
}

/**
 * Derive heuristic pollution cause estimates from weather, diurnal timing,
 * and pollutant ratios. Explicitly presented as estimates, not source-apportionment lab measurements.
 */
export function estimatePollutionFactors(
  point: HourlyDataPoint,
  utcOffsetSeconds: number
): PollutionFactorEstimate[] {
  const factors: PollutionFactorEstimate[] = [];
  const wind = point.windSpeed;
  const humidity = point.humidity;
  const localHour = getCityLocalHour(point.epochSec, utcOffsetSeconds);
  const pm25 = point.pm2_5;
  const pm10 = point.pm10;
  const no2 = point.no2;
  const so2 = point.so2;
  const o3 = point.o3;
  const coMg = point.coUgM3 !== null ? coUgToMg(point.coUgM3) : null;

  // 1. Wind dispersion vs stagnation
  if (wind !== null) {
    if (wind < 6) {
      factors.push({
        id: 'wind',
        title: 'Weak Wind Stagnation',
        signalLabel: 'Meteorological Trap',
        impact: 'increasing',
        strength: Math.min(95, Math.round(90 - wind * 6)),
        summary:
          'Calm surface winds prevent exhaust and dust from dispersing horizontally, letting emissions pool over the city.',
        evidence: `Wind speed at 10m is only ${wind.toFixed(1)} km/h`,
      });
    } else if (wind >= 15) {
      factors.push({
        id: 'wind',
        title: 'Active Wind Ventilation',
        signalLabel: 'Dispersion Helper',
        impact: 'mitigating',
        strength: Math.min(90, Math.round(35 + wind * 2)),
        summary:
          'Stronger surface airflow dilutes local emissions and sweeps accumulated haze downwind.',
        evidence: `Wind speed at 10m is ${wind.toFixed(1)} km/h`,
      });
    } else {
      factors.push({
        id: 'wind',
        title: 'Moderate Surface Airflow',
        signalLabel: 'Meteorology',
        impact: 'neutral',
        strength: 45,
        summary:
          'Breezes provide partial dilution, though persistent local sources can still accumulate.',
        evidence: `Wind speed at 10m is ${wind.toFixed(1)} km/h`,
      });
    }
  }

  // 2. Humidity & hygroscopic growth
  if (humidity !== null) {
    if (humidity >= 75) {
      factors.push({
        id: 'humidity',
        title: 'High Humidity & Aerosol Swelling',
        signalLabel: 'Atmospheric Moisture',
        impact: 'increasing',
        strength: Math.min(90, Math.round(50 + (humidity - 70) * 1.4)),
        summary:
          'Humid air causes fine particles to absorb water and swell, increasing light-scattering haze and slowing vertical mixing.',
        evidence: `Relative humidity is ${Math.round(humidity)}%`,
      });
    } else if (humidity <= 35) {
      factors.push({
        id: 'humidity',
        title: 'Dry Air Dust Resuspension',
        signalLabel: 'Dry Conditions',
        impact: 'increasing',
        strength: 58,
        summary:
          'Low moisture dries unpaved soil and road surfaces, making coarse dust easier to kick up.',
        evidence: `Relative humidity is ${Math.round(humidity)}%`,
      });
    }
  }

  // 3. Diurnal boundary layer & rush hour
  const isNightInversion = localHour >= 20 || localHour <= 6;
  const isRushHour = (localHour >= 7 && localHour <= 10) || (localHour >= 18 && localHour <= 21);
  if (isNightInversion || isRushHour) {
    factors.push({
      id: 'diurnal',
      title: isNightInversion ? 'Shallow Boundary Layer Inversion' : 'Peak Commute Emission Window',
      signalLabel: 'Time-of-Day Estimate',
      impact: 'increasing',
      strength: isNightInversion ? 78 : 72,
      summary: isNightInversion
        ? 'Cooler evening/early-morning air compresses the mixing layer close to the ground, concentrating pollutants near breathing height.'
        : 'Morning and evening commute peaks elevate tailpipe NO₂, CO, and road dust simultaneously.',
      evidence: `City local hour is ${localHour.toString().padStart(2, '0')}:00`,
    });
  } else {
    factors.push({
      id: 'diurnal',
      title: 'Daytime Thermal Mixing',
      signalLabel: 'Time-of-Day Estimate',
      impact: 'mitigating',
      strength: 55,
      summary:
        'Midday solar heating lifts the atmospheric boundary layer, giving ground-level pollution more vertical volume to dilute.',
      evidence: `City local hour is ${localHour.toString().padStart(2, '0')}:00`,
    });
  }

  // 4. PM2.5 / PM10 combustion vs coarse dust ratio
  if (pm25 !== null && pm10 !== null && pm10 > 10) {
    const ratio = pm25 / pm10;
    if (ratio >= 0.6) {
      factors.push({
        id: 'pm-ratio',
        title: 'Combustion & Secondary Aerosol Signature',
        signalLabel: 'PM₂.₅ / PM₁₀ Ratio',
        impact: 'increasing',
        strength: Math.min(92, Math.round(ratio * 100)),
        summary:
          'Fine particles dominate coarse dust, pointing strongly toward tailpipe exhaust, biomass/crop burning, or secondary sulfates/nitrates.',
        evidence: `PM₂.₅ / PM₁₀ = ${ratio.toFixed(2)} (${pm25.toFixed(0)} vs ${pm10.toFixed(0)} µg/m³)`,
      });
    } else if (ratio <= 0.42) {
      factors.push({
        id: 'pm-ratio',
        title: 'Coarse Road & Construction Dust Signature',
        signalLabel: 'PM₂.₅ / PM₁₀ Ratio',
        impact: 'increasing',
        strength: Math.min(88, Math.round((1 - ratio) * 95)),
        summary:
          'A high share of coarse PM₁₀ indicates mechanical dust—unpaved roads, construction debris, or windblown soil.',
        evidence: `PM₂.₅ / PM₁₀ = ${ratio.toFixed(2)} (${pm25.toFixed(0)} vs ${pm10.toFixed(0)} µg/m³)`,
      });
    }
  }

  // 5. NO2 vs SO2 + CO traffic / industrial / photochemical signal
  if (no2 !== null && so2 !== null) {
    if (no2 > 45 && (so2 < 20 || no2 / Math.max(1, so2) > 3)) {
      factors.push({
        id: 'gas-ratio',
        title: 'Traffic & Urban Combustion Dominance',
        signalLabel: 'NO₂ / SO₂ Ratio',
        impact: 'increasing',
        strength: Math.min(85, Math.round(45 + no2 * 0.5)),
        summary:
          'Elevated NO₂ relative to SO₂ is characteristic of motor vehicles and urban traffic congestion rather than coal/heavy fuel alone.',
        evidence: `NO₂ ${no2.toFixed(0)} µg/m³ vs SO₂ ${so2.toFixed(0)} µg/m³${coMg !== null ? ` · CO ${coMg.toFixed(2)} mg/m³` : ''}`,
      });
    } else if (so2 >= 25) {
      factors.push({
        id: 'gas-ratio',
        title: 'Industrial / Solid-Fuel Sulfur Signal',
        signalLabel: 'SO₂ Elevation',
        impact: 'increasing',
        strength: Math.min(86, Math.round(45 + so2 * 0.6)),
        summary:
          'Noticeable SO₂ points to coal power, brick kilns, diesel generators, or industrial fuel combustion upwind.',
        evidence: `SO₂ is ${so2.toFixed(0)} µg/m³ (NO₂ ${no2.toFixed(0)} µg/m³)`,
      });
    }
  }

  if (o3 !== null && o3 >= 90) {
    factors.push({
      id: 'ozone',
      title: 'Photochemical Ozone Buildup',
      signalLabel: 'Sunlight + NOₓ',
      impact: 'increasing',
      strength: Math.min(85, Math.round(40 + o3 * 0.35)),
      summary:
        'Strong sunlight is cooking traffic NOₓ and volatile organic gases into ground-level ozone.',
      evidence: `Hourly O₃ is ${o3.toFixed(0)} µg/m³`,
    });
  }

  return factors.sort((a, b) => b.strength - a.strength);
}
