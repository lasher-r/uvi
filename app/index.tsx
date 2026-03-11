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
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';

import styles from '../components/uv/styles';

import {
  cancelStoredExposureNotification,
  EXPOSURE_TIMER_END_KEY,
  EXPOSURE_TIMER_NOTIFICATION_ID_KEY,
  fetchOpenUv,
  formatLocalTime,
  formatMinutes,
  formatShortHour,
  formatTimer,
  getBackgroundColors,
  getUvMeta,
} from '../components/uv/helpers';

import ChartCard from '../components/uv/ChartCard';
import Header from '../components/uv/Header';
import HeroCard from '../components/uv/HeroCard';
import SmallCards from '../components/uv/SmallCards';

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
        <Header label={coords?.label ?? 'Locating...'} onRefresh={() => loadData(true)} styles={styles} />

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
            <HeroCard
              uvMeta={uvMeta}
              uv={uv}
              current={current}
              timerSecondsLeft={timerSecondsLeft}
              st1={st1}
              startExposureTimer={startExposureTimer}
              cancelExposureTimer={cancelExposureTimer}
              formatTimer={formatTimer}
              formatMinutes={formatMinutes}
              styles={styles}
            />

            <SmallCards peakForecast={peakForecast} current={current} formatLocalTime={formatLocalTime} styles={styles} />

            <ChartCard nextThree={nextThree} uv={uv} formatShortHour={formatShortHour} styles={styles} />
          </>
        )}
      </ScrollView>
    </LinearGradient>
  );
}

