import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const OPENUV_API_KEY = process.env.EXPO_PUBLIC_OPENUV_API_KEY ?? '';
const OPENUV_BASE_URL = 'https://api.openuv.io/api/v1';

const EXPOSURE_TIMER_END_KEY = 'uv-exposure-timer-end';
const EXPOSURE_TIMER_NOTIFICATION_ID_KEY = 'uv-exposure-timer-notification-id';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

type CurrentUvResponse = {
  result: {
    uv: number;
    uv_time: string;
    uv_max?: number;
    uv_max_time?: string;
    ozone?: number;
    ozone_time?: string;
    safe_exposure_time?: {
      st1?: number | null;
      st2?: number | null;
      st3?: number | null;
      st4?: number | null;
      st5?: number | null;
      st6?: number | null;
    };
    sun_info?: {
      sun_times?: {
        sunrise?: string;
        sunset?: string;
        solarNoon?: string;
        goldenHour?: string;
        goldenHourEnd?: string;
      };
      sun_position?: {
        azimuth?: number;
        altitude?: number;
      };
    };
  };
};

type ForecastPoint = {
  uv: number;
  uv_time: string;
  sun_position?: {
    azimuth?: number;
    altitude?: number;
  };
};

type ForecastResponse = {
  result: ForecastPoint[];
};

type LocationCoords = {
  latitude: number;
  longitude: number;
  altitude: number;
  label: string;
};

const FALLBACK_LOCATION: LocationCoords = {
  latitude: 40.42,
  longitude: -101.78,
  altitude: 1425,
  label: 'Fallback location',
};

const UV_LEVELS = [
  { max: 2, label: 'Low', advice: 'Nice time to be outside.' },
  { max: 5, label: 'Moderate', advice: 'Sunscreen is a good idea.' },
  { max: 7, label: 'High', advice: 'Hat, shade, and sunscreen recommended.' },
  { max: 10, label: 'Very High', advice: 'Limit midday sun if possible.' },
  { max: Infinity, label: 'Extreme', advice: 'Avoid direct sun exposure.' },
];

function getUvMeta(uv: number) {
  return UV_LEVELS.find((level) => uv <= level.max) ?? UV_LEVELS[0];
}

function getBackgroundColors(uv: number): [string, string, string] {
  if (uv <= 2) return ['#0B1020', '#0F3D5E', '#1F7A8C'];
  if (uv <= 5) return ['#1A1135', '#5A3E85', '#F4B860'];
  if (uv <= 7) return ['#2B124C', '#A14A76', '#FFB347'];
  if (uv <= 10) return ['#3D0C11', '#8C1C13', '#FF7B54'];
  return ['#2A0A0A', '#6A040F', '#FAA307'];
}

function formatLocalTime(iso?: string) {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatMinutes(value?: number | null) {
  if (value == null) return '—';
  if (value < 60) return `${value} min`;
  const hours = Math.floor(value / 60);
  const minutes = value % 60;
  if (!minutes) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

function formatShortHour(iso: string) {
  return new Date(iso).toLocaleTimeString([], {
    hour: 'numeric',
  });
}

function formatTimer(secondsRemaining: number) {
  const totalMinutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;

  if (totalMinutes <= 0) return `${seconds}s`;

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours <= 0) {
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
  }

  return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(
    2,
    '0'
  )}`;
}

async function fetchOpenUv<T>(path: string, params: Record<string, string | number>) {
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

async function cancelStoredExposureNotification() {
  const notificationId = await AsyncStorage.getItem(EXPOSURE_TIMER_NOTIFICATION_ID_KEY);
  if (notificationId) {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
    await AsyncStorage.removeItem(EXPOSURE_TIMER_NOTIFICATION_ID_KEY);
  }
}

export default function UvIndexScreen() {
  const [coords, setCoords] = useState<LocationCoords | null>(null);
  const [current, setCurrent] = useState<CurrentUvResponse['result'] | null>(null);
  const [forecast, setForecast] = useState<ForecastPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [timerEndTime, setTimerEndTime] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  const uv = current?.uv ?? 0;
  const st1 = current?.safe_exposure_time?.st1;
  const uvMeta = useMemo(() => getUvMeta(uv), [uv]);
  const colors = useMemo(() => getBackgroundColors(uv), [uv]);

  const timerSecondsLeft =
    timerEndTime != null ? Math.max(0, Math.ceil((timerEndTime - now) / 1000)) : null;

  const peakForecast = useMemo(() => {
    if (!forecast.length) return null;
    return forecast.reduce((max, item) => (item.uv > max.uv ? item : max), forecast[0]);
  }, [forecast]);

  const nextThree = useMemo(() => forecast.slice(0, 6), [forecast]);

  const loadData = useCallback(async (isRefresh = false) => {
    try {
      setError(null);
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      let nextLocation = FALLBACK_LOCATION;

      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status === 'granted') {
        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        const reverse = await Location.reverseGeocodeAsync({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });

        const place = reverse[0];
        nextLocation = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          altitude: Math.round(position.coords.altitude ?? 0),
          label: [place?.city, place?.region].filter(Boolean).join(', ') || 'Current location',
        };
      }

      setCoords(nextLocation);

      const baseParams = {
        lat: nextLocation.latitude,
        lng: nextLocation.longitude,
        alt: nextLocation.altitude,
      };

      const [currentResponse, forecastResponse] = await Promise.all([
        fetchOpenUv<CurrentUvResponse>('/uv', baseParams),
        fetchOpenUv<ForecastResponse>('/forecast', baseParams),
      ]);

      setCurrent(currentResponse.result);
      setForecast(forecastResponse.result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const startExposureTimer = useCallback(async () => {
    if (st1 == null || st1 <= 0) {
      Alert.alert('Timer unavailable', 'Safe exposure time is not available right now.');
      return;
    }

    const permissions = await Notifications.getPermissionsAsync();
    let finalStatus = permissions.status;

    if (finalStatus !== 'granted') {
      const requested = await Notifications.requestPermissionsAsync();
      finalStatus = requested.status;
    }

    if (finalStatus !== 'granted') {
      Alert.alert(
        'Notifications disabled',
        'Please allow notifications so the timer can finish reliably.'
      );
      return;
    }

    const endTime = Date.now() + st1 * 60 * 1000;

    await cancelStoredExposureNotification();

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'UV timer finished',
        body: 'Your Skin Type I exposure timer has ended.',
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(endTime),
      },
    });

    await AsyncStorage.setItem(EXPOSURE_TIMER_END_KEY, String(endTime));
    await AsyncStorage.setItem(EXPOSURE_TIMER_NOTIFICATION_ID_KEY, notificationId);

    setTimerEndTime(endTime);
    setNow(Date.now());
  }, [st1]);

  const cancelExposureTimer = useCallback(async () => {
    await cancelStoredExposureNotification();
    await AsyncStorage.removeItem(EXPOSURE_TIMER_END_KEY);
    setTimerEndTime(null);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const prepareNotifications = async () => {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
        });
      }
    };

    prepareNotifications();
  }, []);

  useEffect(() => {
    const restoreTimer = async () => {
      const storedEnd = await AsyncStorage.getItem(EXPOSURE_TIMER_END_KEY);
      if (!storedEnd) return;

      const endTime = Number(storedEnd);
      if (Number.isNaN(endTime) || endTime <= Date.now()) {
        await AsyncStorage.removeItem(EXPOSURE_TIMER_END_KEY);
        await cancelStoredExposureNotification();
        setTimerEndTime(null);
        return;
      }

      setTimerEndTime(endTime);
      setNow(Date.now());
    };

    restoreTimer();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const clearExpiredTimer = async () => {
      if (timerEndTime == null) return;
      if (timerEndTime > now) return;

      await AsyncStorage.removeItem(EXPOSURE_TIMER_END_KEY);
      await AsyncStorage.removeItem(EXPOSURE_TIMER_NOTIFICATION_ID_KEY);
      setTimerEndTime(null);
    };

    clearExpiredTimer();
  }, [timerEndTime, now]);

  return (
    <LinearGradient colors={colors} style={styles.container}>
      <StatusBar style="light" />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor="#fff"
          />
        }
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.eyebrow}>UV INDEX</Text>
            <Text style={styles.location}>{coords?.label ?? 'Locating...'}</Text>
          </View>

          <Pressable style={styles.refreshButton} onPress={() => loadData(true)}>
            <Ionicons name="refresh" size={18} color="#fff" />
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.stateText}>Checking the sun…</Text>
          </View>
        ) : error ? (
          <BlurView intensity={35} tint="dark" style={styles.errorCard}>
            <Text style={styles.errorTitle}>Couldn’t load UV data</Text>
            <Text style={styles.errorBody}>{error}</Text>
          </BlurView>
        ) : (
          <>
            <BlurView intensity={40} tint="dark" style={styles.heroCard}>
              <Text style={styles.heroLabel}>{uvMeta.label}</Text>
              <Text style={styles.heroValue}>{uv.toFixed(1)}</Text>
              <Text style={styles.heroAdvice}>{uvMeta.advice}</Text>

              <View style={styles.heroMetaRow}>
                <Pressable
                  style={[styles.metaPill, timerSecondsLeft ? styles.metaPillActive : null]}
                  onPress={timerSecondsLeft ? cancelExposureTimer : startExposureTimer}
                >
                  <Ionicons
                    name={timerSecondsLeft ? 'timer' : 'walk'}
                    size={14}
                    color="#fff"
                  />
                  <Text style={styles.metaPillText}>
                    {timerSecondsLeft != null && timerSecondsLeft > 0
                      ? `Timer: ${formatTimer(timerSecondsLeft)}`
                      : `Skin type I: ${formatMinutes(st1)}`}
                  </Text>
                </Pressable>

                <View style={styles.metaPill}>
                  <Ionicons name="sunny" size={14} color="#fff" />
                  <Text style={styles.metaPillText}>
                    Peak: {current?.uv_max?.toFixed(1) ?? '—'}
                  </Text>
                </View>
              </View>

              <Text style={styles.heroHint}>
                {timerSecondsLeft ? 'Tap timer to cancel' : 'Tap Skin type I to start timer'}
              </Text>
            </BlurView>

            <View style={styles.grid}>
              <BlurView intensity={28} tint="dark" style={styles.smallCard}>
                <Text style={styles.cardTitle}>Peak today</Text>
                <Text style={styles.cardValue}>{peakForecast?.uv.toFixed(1) ?? '—'}</Text>
                <Text style={styles.cardSub}>
                  {peakForecast ? formatLocalTime(peakForecast.uv_time) : '—'}
                </Text>
              </BlurView>

              <BlurView intensity={28} tint="dark" style={styles.smallCard}>
                <Text style={styles.cardTitle}>Sunrise / Sunset</Text>
                <Text style={styles.cardValueSmall}>
                  {formatLocalTime(current?.sun_info?.sun_times?.sunrise)} /{' '}
                  {formatLocalTime(current?.sun_info?.sun_times?.sunset)}
                </Text>
                <Text style={styles.cardSub}>Local time</Text>
              </BlurView>

              <BlurView intensity={28} tint="dark" style={styles.smallCard}>
                <Text style={styles.cardTitle}>Ozone</Text>
                <Text style={styles.cardValue}>{current?.ozone?.toFixed(0) ?? '—'}</Text>
                <Text style={styles.cardSub}>Dobson units</Text>
              </BlurView>

              <BlurView intensity={28} tint="dark" style={styles.smallCard}>
                <Text style={styles.cardTitle}>Solar noon</Text>
                <Text style={styles.cardValueSmall}>
                  {formatLocalTime(current?.sun_info?.sun_times?.solarNoon)}
                </Text>
                <Text style={styles.cardSub}>Best light / strongest sun</Text>
              </BlurView>
            </View>

            <BlurView intensity={28} tint="dark" style={styles.chartCard}>
              <View style={styles.chartHeaderRow}>
                <Text style={styles.chartTitle}>Today’s UV curve</Text>
                <Text style={styles.chartSubtitle}>Next hours</Text>
              </View>

              <View style={styles.sparkRow}>
                {nextThree.map((point, index) => {
                  const height = Math.max(10, point.uv * 22);
                  const active = Math.abs(point.uv - uv) < 0.25;

                  return (
                    <View key={`${point.uv_time}-${index}`} style={styles.sparkItem}>
                      <Text style={styles.sparkValue}>{point.uv.toFixed(1)}</Text>
                      <View
                        style={[styles.sparkBar, { height }, active && styles.sparkBarActive]}
                      />
                      <Text style={styles.sparkTime}>{formatShortHour(point.uv_time)}</Text>
                    </View>
                  );
                })}
              </View>
            </BlurView>
          </>
        )}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingTop: 70,
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 18,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eyebrow: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    letterSpacing: 2,
    fontWeight: '700',
  },
  location: {
    marginTop: 6,
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
  },
  refreshButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerState: {
    paddingTop: 80,
    alignItems: 'center',
    gap: 12,
  },
  stateText: {
    color: '#fff',
    fontSize: 16,
  },
  errorCard: {
    borderRadius: 28,
    overflow: 'hidden',
    padding: 20,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  errorTitle: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 20,
    marginBottom: 6,
  },
  errorBody: {
    color: 'rgba(255,255,255,0.86)',
    lineHeight: 20,
  },
  heroCard: {
    borderRadius: 32,
    padding: 24,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.1)',
    minHeight: 220,
    justifyContent: 'space-between',
  },
  heroLabel: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 18,
    fontWeight: '700',
  },
  heroValue: {
    color: '#fff',
    fontSize: 84,
    lineHeight: 88,
    fontWeight: '900',
    letterSpacing: -3,
  },
  heroAdvice: {
    color: '#fff',
    fontSize: 17,
    lineHeight: 24,
    maxWidth: '90%',
  },
  heroMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 16,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  metaPillActive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  metaPillText: {
    color: '#fff',
    fontWeight: '600',
  },
  heroHint: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    marginTop: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  smallCard: {
    width: '48%',
    minHeight: 120,
    borderRadius: 24,
    overflow: 'hidden',
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  cardTitle: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 14,
    fontWeight: '700',
  },
  cardValue: {
    color: '#fff',
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '900',
    marginTop: 10,
  },
  cardValueSmall: {
    color: '#fff',
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    marginTop: 10,
  },
  cardSub: {
    color: 'rgba(255,255,255,0.72)',
    marginTop: 8,
    fontSize: 13,
  },
  chartCard: {
    borderRadius: 28,
    overflow: 'hidden',
    padding: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  chartHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 16,
  },
  chartTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
  },
  chartSubtitle: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 13,
  },
  sparkRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    minHeight: 150,
    gap: 8,
  },
  sparkItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  sparkValue: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  sparkBar: {
    width: 22,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  sparkBarActive: {
    width: 26,
    backgroundColor: '#fff',
  },
  sparkTime: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    fontWeight: '600',
  },
});
