// components/uv/mockData.ts

import type { CurrentUvResponse, ForecastResponse } from './types';

export const mockCurrentUvResponse: CurrentUvResponse = {
  result: {
    uv: 1.5,
    uv_time: '2026-03-10T16:01:00.000Z', // 10:01 AM local
    uv_max: 4.1,
    uv_max_time: '2026-03-10T19:18:00.000Z', // 1:18 PM local
    ozone: 332.5,
    ozone_time: '2026-03-10T16:00:00.000Z',
    safe_exposure_time: {
      st1: 110,
      st2: 140,
      st3: 180,
      st4: 230,
      st5: null,
      st6: null,
    },
    sun_info: {
      sun_times: {
        solarNoon: '2026-03-10T19:10:00.000Z',      // 1:10 PM local
        // nadir: '2026-03-10T07:10:00.000Z',          // 1:10 AM local
        sunrise: '2026-03-10T13:22:00.000Z',        // 7:18 AM local
        sunset: '2026-03-11T01:02:00.000Z',         // 7:02 PM local
        // sunriseEnd: '2026-03-10T13:21:00.000Z',     // 7:21 AM local
        // sunsetStart: '2026-03-11T00:59:00.000Z',    // 6:59 PM local
        // dawn: '2026-03-10T12:47:00.000Z',           // 6:47 AM local
        // dusk: '2026-03-11T01:33:00.000Z',           // 7:33 PM local
        // nauticalDawn: '2026-03-10T12:10:00.000Z',   // 6:10 AM local
        // nauticalDusk: '2026-03-11T02:10:00.000Z',   // 8:10 PM local
        // nightEnd: '2026-03-10T11:33:00.000Z',       // 5:33 AM local
        // night: '2026-03-11T02:47:00.000Z',          // 8:47 PM local
        goldenHourEnd: '2026-03-10T14:02:00.000Z',  // 8:02 AM local
        goldenHour: '2026-03-11T00:18:00.000Z',     // 6:18 PM local
      },
      sun_position: {
        azimuth: 1.49,
        altitude: 0.52,
      },
    },
  },
};

export const mockForecastResponse: ForecastResponse = {
  result: [
    {
      uv: 0,
      uv_time: '2026-03-10T13:18:00.000Z', // 7:18 AM
      sun_position: { azimuth: -1.46, altitude: -0.01 },
    },
    {
      uv: 0.2,
      uv_time: '2026-03-10T14:18:00.000Z', // 8:18 AM
      sun_position: { azimuth: -1.26, altitude: 0.14 },
    },
    {
      uv: 0.6,
      uv_time: '2026-03-10T15:18:00.000Z', // 9:18 AM
      sun_position: { azimuth: -1.04, altitude: 0.29 },
    },
    {
      uv: 1.4,
      uv_time: '2026-03-10T16:18:00.000Z', // 10:18 AM
      sun_position: { azimuth: -0.79, altitude: 0.42 },
    },
    {
      uv: 2.6,
      uv_time: '2026-03-10T17:18:00.000Z', // 11:18 AM
      sun_position: { azimuth: -0.52, altitude: 0.52 },
    },
    {
      uv: 3.5,
      uv_time: '2026-03-10T18:18:00.000Z', // 12:18 PM
      sun_position: { azimuth: -0.22, altitude: 0.58 },
    },
    {
      uv: 4.1,
      uv_time: '2026-03-10T19:18:00.000Z', // 1:18 PM
      sun_position: { azimuth: 0.08, altitude: 0.59 },
    },
    {
      uv: 3.7,
      uv_time: '2026-03-10T20:18:00.000Z', // 2:18 PM
      sun_position: { azimuth: 0.39, altitude: 0.55 },
    },
    {
      uv: 2.8,
      uv_time: '2026-03-10T21:18:00.000Z', // 3:18 PM
      sun_position: { azimuth: 0.68, altitude: 0.47 },
    },
    {
      uv: 1.8,
      uv_time: '2026-03-10T22:18:00.000Z', // 4:18 PM
      sun_position: { azimuth: 0.93, altitude: 0.35 },
    },
    {
      uv: 0.9,
      uv_time: '2026-03-10T23:18:00.000Z', // 5:18 PM
      sun_position: { azimuth: 1.16, altitude: 0.21 },
    },
    {
      uv: 0.2,
      uv_time: '2026-03-11T00:18:00.000Z', // 6:18 PM
      sun_position: { azimuth: 1.37, altitude: 0.06 },
    },
  ],
};