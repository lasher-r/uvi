// components/uv/types.ts

export type SafeExposureTime = {
  st1?: number | null;
  st2?: number | null;
  st3?: number | null;
  st4?: number | null;
  st5?: number | null;
  st6?: number | null;
};

export type SunTimes = {
  sunrise?: string;
  sunset?: string;
  solarNoon?: string;
  goldenHour?: string;
  goldenHourEnd?: string;
};

export type SunPosition = {
  azimuth?: number;
  altitude?: number;
};

export type CurrentUvResult = {
  uv: number;
  uv_time: string;
  uv_max?: number;
  uv_max_time?: string;
  ozone?: number;
  ozone_time?: string;
  safe_exposure_time?: SafeExposureTime;
  sun_info?: {
    sun_times?: SunTimes;
    sun_position?: SunPosition;
  };
};

export type CurrentUvResponse = {
  result: CurrentUvResult;
};

export type ForecastPoint = {
  uv: number;
  uv_time: string;
  sun_position?: SunPosition;
};

export type ForecastResponse = {
  result: ForecastPoint[];
};

export type LocationCoords = {
  latitude: number;
  longitude: number;
  altitude: number;
  label: string;
};

export type UvMeta = {
  label: string;
  advice: string;
};