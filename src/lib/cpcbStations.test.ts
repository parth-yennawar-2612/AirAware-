import { describe, expect, it } from 'vitest';
import { groupCpcbStationRecords } from './cpcbStations';

describe('groupCpcbStationRecords (data.gov.in sub-index handling)', () => {
  it('treats pollutant_avg strictly as CPCB sub-index (max across pollutants), NOT concentration', () => {
    const rows = [
      {
        station: 'Anand Vihar, Delhi - DPCC',
        city: 'Delhi',
        state: 'Delhi',
        last_update: '12-12-2026 14:00:00',
        latitude: '28.6468',
        longitude: '77.3160',
        pollutant_id: 'PM2.5',
        pollutant_min: '180',
        pollutant_max: '340',
        pollutant_avg: '260', // Already sub-index 260 (Poor), NOT 260 µg/m³ (which would be >400 Severe!)
      },
      {
        station: 'Anand Vihar, Delhi - DPCC',
        city: 'Delhi',
        state: 'Delhi',
        last_update: '12-12-2026 14:00:00',
        latitude: '28.6468',
        longitude: '77.3160',
        pollutant_id: 'NO2',
        pollutant_min: '40',
        pollutant_max: '95',
        pollutant_avg: '72',
      },
      {
        station: 'Anand Vihar, Delhi - DPCC',
        city: 'Delhi',
        state: 'Delhi',
        last_update: '12-12-2026 14:00:00',
        latitude: '28.6468',
        longitude: '77.3160',
        pollutant_id: 'CO',
        pollutant_avg: 'NA',
      },
    ];

    const stations = groupCpcbStationRecords(rows, 28.6139, 77.209);
    expect(stations).toHaveLength(1);
    expect(stations[0].stationAqi).toBe(260);
    expect(stations[0].category?.name).toBe('Poor');
    expect(stations[0].predominantPollutant).toBe('PM2.5');
    expect(stations[0].pollutantSubIndices).toHaveLength(2);
    expect(stations[0].distanceKm).toBeGreaterThan(0);
  });
});
