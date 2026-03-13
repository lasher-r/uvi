// components/uv/helpers.ts

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { mockCurrentUvResponse, mockForecastResponse } from './mockData';

export const OPENUV_API_KEY = process.env.EXPO_PUBLIC_OPENUV_API_KEY ?? '';
export const OPENUV_BASE_URL = 'https://api.openuv.io/api/v1';

export const EXPOSURE_TIMER_END_KEY = 'uv-exposure-timer-end';
export const EXPOSURE_TIMER_NOTIFICATION_ID_KEY = 'uv-exposure-timer-notification-id';

export const UV_CACHE_KEY = 'uv-cache-current';
export const UV_FORECAST_CACHE_KEY = 'uv-cache-forecast';
export const UV_CACHE_SAVED_AT_KEY = 'uv-cache-saved-at';
export const UV_CACHE_LOCATION_KEY = 'uv-cache-location';
export const UV_CACHE_MAX_AGE_MS = 1000 * 60 * 60; // 60 minutes

const USE_MOCK_UV_DATA = false;

const UV_LEVELS = [
  { max: 2, label: 'Low', advice: 'Nice time to be outside.' },
  { max: 5, label: 'Moderate', advice: 'Sunscreen is a good idea.' },
  { max: 7, label: 'High', advice: 'Hat, shade, and sunscreen recommended.' },
  { max: 10, label: 'Very High', advice: 'Limit midday sun if possible.' },
  { max: Infinity, label: 'Extreme', advice: 'Avoid direct sun exposure.' },
];

export function getUvMeta(uv: number) {
  return UV_LEVELS.find((level) => uv <= level.max) ?? UV_LEVELS[0];
}

export function getBackgroundColors(uv: number): [string, string, string] {
  if (uv <= 2) return ['#0B1020', '#0F3D5E', '#1F7A8C'];
  if (uv <= 5) return ['#1A1135', '#5A3E85', '#F4B860'];
  if (uv <= 7) return ['#2B124C', '#A14A76', '#FFB347'];
  if (uv <= 10) return ['#3D0C11', '#8C1C13', '#FF7B54'];
  return ['#2A0A0A', '#6A040F', '#FAA307'];
}

export function formatLocalTime(iso?: string) {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatMinutes(value?: number | null) {
  if (value == null) return '—';
  if (value < 60) return `${value} min`;
  const hours = Math.floor(value / 60);
  const minutes = value % 60;
  if (!minutes) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

export function formatShortHour(iso: string) {
  return new Date(iso).toLocaleTimeString([], {
    hour: 'numeric',
  });
}

export function formatTimer(secondsRemaining: number) {
  const totalMinutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;

  if (totalMinutes <= 0) return `${seconds}s`;

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours <= 0) {
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
  }

  return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export async function fetchOpenUv<T>(path: string, params: Record<string, string | number>) {
  if (USE_MOCK_UV_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 500)); // Simulate network delay

    if (path === '/uv') {
      return mockCurrentUvResponse as T;
    }

    if (path === '/forecast') {
      return mockForecastResponse as T;
    }

    throw new Error(`No mock data defined for path: ${path}`);
  }

  if (!OPENUV_API_KEY) {
    throw new Error('Missing EXPO_PUBLIC_OPENUV_API_KEY');
  }

  const query = new URLSearchParams(
    Object.entries(params).reduce<Record<string, string>>((acc, [key, value]) => {
      acc[key] = String(value);
      return acc;
    }, {})
  ).toString();

  const response = await fetch(`${OPENUV_BASE_URL}${path}?${query}`, {
    headers: {
      'x-access-token': OPENUV_API_KEY,
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`OpenUV request failed: ${response.status} ${text}`);
  }

  return (await response.json()) as T;
}

export async function cancelStoredExposureNotification() {
  const notificationId = await AsyncStorage.getItem(EXPOSURE_TIMER_NOTIFICATION_ID_KEY);
  if (notificationId) {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
    await AsyncStorage.removeItem(EXPOSURE_TIMER_NOTIFICATION_ID_KEY);
  }
}

export async function saveUvCache(current: unknown, forecast: unknown, location: unknown) {
  const now = Date.now();

  await AsyncStorage.multiSet([
    [UV_CACHE_KEY, JSON.stringify(current)],
    [UV_FORECAST_CACHE_KEY, JSON.stringify(forecast)],
    [UV_CACHE_LOCATION_KEY, JSON.stringify(location)],
    [UV_CACHE_SAVED_AT_KEY, String(now)],
  ]);
}

export async function loadUvCache<TCurrent, TForecast, TLocation>() {
  const entries = await AsyncStorage.multiGet([
    UV_CACHE_KEY,
    UV_FORECAST_CACHE_KEY,
    UV_CACHE_LOCATION_KEY,
    UV_CACHE_SAVED_AT_KEY,
  ]);

  const currentRaw = entries[0][1];
  const forecastRaw = entries[1][1];
  const locationRaw = entries[2][1];
  const savedAtRaw = entries[3][1];

  if (!currentRaw || !forecastRaw || !locationRaw || !savedAtRaw) {
    return null;
  }

  const savedAt = Number(savedAtRaw);

  if (Number.isNaN(savedAt)) {
    return null;
  }

  return {
    current: JSON.parse(currentRaw) as TCurrent,
    forecast: JSON.parse(forecastRaw) as TForecast,
    location: JSON.parse(locationRaw) as TLocation,
    savedAt,
  };
}

export function isUvCacheFresh(savedAt: number) {
  return Date.now() - savedAt < UV_CACHE_MAX_AGE_MS;
}
