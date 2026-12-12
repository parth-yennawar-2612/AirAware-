import { describe, expect, it } from 'vitest';
import {
  calculateCpcbAqiAtHour,
  calculateSubIndex,
  computeTrailingMean,
  coUgToMg,
  exceedsSevereScale,
  getAqiCategory,
  type HourlyPollutants,
} from './aqi';

describe('coUgToMg', () => {
  it('converts µg/m³ to mg/m³ accurately', () => {
    expect(coUgToMg(1000)).toBe(1);
    expect(coUgToMg(2500)).toBe(2.5);
    expect(coUgToMg(450)).toBe(0.45);
    expect(coUgToMg(0)).toBe(0);
    expect(coUgToMg(-10)).toBe(0);
  });
});

describe('CPCB exact boundary transitions', () => {
  it('respects every PM2.5 category boundary without off-by-one leakage', () => {
    expect(calculateSubIndex('pm2_5', 0)).toBe(0);
    expect(calculateSubIndex('pm2_5', 30)).toBe(50);
    expect(getAqiCategory(calculateSubIndex('pm2_5', 30)).name).toBe('Good');

    expect(calculateSubIndex('pm2_5', 30.1)).toBe(51);
    expect(getAqiCategory(calculateSubIndex('pm2_5', 30.1)).name).toBe('Satisfactory');

    expect(calculateSubIndex('pm2_5', 60)).toBe(100);
    expect(calculateSubIndex('pm2_5', 60.1)).toBe(101);
    expect(getAqiCategory(calculateSubIndex('pm2_5', 60.1)).name).toBe('Moderate');

    expect(calculateSubIndex('pm2_5', 90)).toBe(200);
    expect(calculateSubIndex('pm2_5', 90.1)).toBe(201);
    expect(getAqiCategory(calculateSubIndex('pm2_5', 90.1)).name).toBe('Poor');

    expect(calculateSubIndex('pm2_5', 120)).toBe(300);
    expect(calculateSubIndex('pm2_5', 120.1)).toBe(301);
    expect(getAqiCategory(calculateSubIndex('pm2_5', 120.1)).name).toBe('Very Poor');

    expect(calculateSubIndex('pm2_5', 250)).toBe(400);
    expect(calculateSubIndex('pm2_5', 250.1)).toBe(401);
    expect(getAqiCategory(calculateSubIndex('pm2_5', 250.1)).name).toBe('Severe');

    expect(calculateSubIndex('pm2_5', 380)).toBe(500);
    expect(calculateSubIndex('pm2_5', 600)).toBe(500);
    expect(exceedsSevereScale('pm2_5', 380)).toBe(false);
    expect(exceedsSevereScale('pm2_5', 380.1)).toBe(true);
  });

  it('respects PM10, NO2, SO2, O3, and CO boundary transitions', () => {
    // PM10: 50 | 100 | 250 | 350 | 430
    expect(calculateSubIndex('pm10', 50)).toBe(50);
    expect(calculateSubIndex('pm10', 50.1)).toBe(51);
    expect(calculateSubIndex('pm10', 100)).toBe(100);
    expect(calculateSubIndex('pm10', 100.1)).toBe(101);
    expect(calculateSubIndex('pm10', 250)).toBe(200);
    expect(calculateSubIndex('pm10', 250.1)).toBe(201);
    expect(calculateSubIndex('pm10', 350)).toBe(300);
    expect(calculateSubIndex('pm10', 430)).toBe(400);
    expect(calculateSubIndex('pm10', 430.1)).toBe(401);

    // NO2: 40 | 80 | 180 | 280 | 400
    expect(calculateSubIndex('no2', 40)).toBe(50);
    expect(calculateSubIndex('no2', 40.1)).toBe(51);
    expect(calculateSubIndex('no2', 80)).toBe(100);
    expect(calculateSubIndex('no2', 180)).toBe(200);
    expect(calculateSubIndex('no2', 280)).toBe(300);
    expect(calculateSubIndex('no2', 400)).toBe(400);
    expect(calculateSubIndex('no2', 400.1)).toBe(401);

    // SO2: 40 | 80 | 380 | 800 | 1600
    expect(calculateSubIndex('so2', 40)).toBe(50);
    expect(calculateSubIndex('so2', 40.1)).toBe(51);
    expect(calculateSubIndex('so2', 80)).toBe(100);
    expect(calculateSubIndex('so2', 380)).toBe(200);
    expect(calculateSubIndex('so2', 800)).toBe(300);
    expect(calculateSubIndex('so2', 1600)).toBe(400);
    expect(calculateSubIndex('so2', 1600.1)).toBe(401);

    // O3 (8h): 50 | 100 | 168 | 208 | 748
    expect(calculateSubIndex('o3', 50)).toBe(50);
    expect(calculateSubIndex('o3', 50.1)).toBe(51);
    expect(calculateSubIndex('o3', 100)).toBe(100);
    expect(calculateSubIndex('o3', 100.1)).toBe(101);
    expect(calculateSubIndex('o3', 168)).toBe(200);
    expect(calculateSubIndex('o3', 208)).toBe(300);
    expect(calculateSubIndex('o3', 748)).toBe(400);
    expect(calculateSubIndex('o3', 748.1)).toBe(401);

    // CO (8h, mg/m³): 1.0 | 2.0 | 10 | 17 | 34
    expect(calculateSubIndex('co', 1.0)).toBe(50);
    expect(calculateSubIndex('co', 1.01)).toBe(51);
    expect(calculateSubIndex('co', 2.0)).toBe(100);
    expect(calculateSubIndex('co', 2.01)).toBe(101);
    expect(calculateSubIndex('co', 10.0)).toBe(200);
    expect(calculateSubIndex('co', 17.0)).toBe(300);
    expect(calculateSubIndex('co', 34.0)).toBe(400);
    expect(calculateSubIndex('co', 34.01)).toBe(401);
  });
});

describe('Averaging periods & CPCB validity criteria', () => {
  it('uses 24-hr averaging for PM/NO2/SO2 and 8-hr averaging for O3/CO', () => {
    const hours: HourlyPollutants[] = Array.from({ length: 24 }, (_, idx) => ({
      pm2_5: 60,
      pm10: 100,
      no2: 40,
      so2: 20,
      o3: idx >= 16 ? 100 : 10,
      coUgM3: idx >= 16 ? 2000 : 200,
    }));

    const result = calculateCpcbAqiAtHour(hours, 23);

    expect(result.meetsMinimumCriteria).toBe(true);
    expect(result.hasMinimumWindowCoverage).toBe(true);
    expect(result.availablePollutants).toBe(6);
    expect(result.readings.pm2_5.sampleCount).toBe(24);
    expect(result.readings.pm2_5.averagedValue).toBeCloseTo(60, 5);
    expect(result.readings.pm2_5.subIndex).toBe(100);

    expect(result.readings.o3.sampleCount).toBe(8);
    expect(result.readings.o3.averagedValue).toBeCloseTo(100, 5);
    expect(result.readings.o3.subIndex).toBe(100);

    expect(result.readings.co.sampleCount).toBe(8);
    expect(result.readings.co.averagedValue).toBeCloseTo(2.0, 5);
    expect(result.readings.co.subIndex).toBe(100);
  });

  it('selects the maximum sub-index and predominant pollutant', () => {
    const hours: HourlyPollutants[] = Array.from({ length: 24 }, () => ({
      pm2_5: 105, // sub-index 251 (Poor)
      pm10: 120,
      no2: 50,
      so2: 20,
      o3: 40,
      coUgM3: 1000,
    }));

    const result = calculateCpcbAqiAtHour(hours, 23);
    expect(result.aqi).toBe(251);
    expect(result.category?.name).toBe('Poor');
    expect(result.predominantPollutant).toBe('pm2_5');
  });

  it('flags minimum criteria & window coverage accurately', () => {
    const hoursNoPm: HourlyPollutants[] = [
      { pm2_5: null, pm10: null, no2: 40, so2: 20, o3: 50, coUgM3: 500 },
    ];
    const resNoPm = calculateCpcbAqiAtHour(hoursNoPm, 0);
    expect(resNoPm.meetsMinimumCriteria).toBe(false);
    expect(resNoPm.hasMinimumWindowCoverage).toBe(false);

    const hoursShort: HourlyPollutants[] = Array.from({ length: 8 }, () => ({
      pm2_5: 45,
      pm10: 80,
      no2: 30,
      so2: 15,
      o3: 40,
      coUgM3: 600,
    }));
    const resShort = calculateCpcbAqiAtHour(hoursShort, 7);
    expect(resShort.meetsMinimumCriteria).toBe(true);
    expect(resShort.hasMinimumWindowCoverage).toBe(false);
  });

  it('ignores null gaps in trailing mean', () => {
    const { mean, count } = computeTrailingMean([10, null, 30, undefined, 50], 4, 5);
    expect(count).toBe(3);
    expect(mean).toBe(30);
  });
});
