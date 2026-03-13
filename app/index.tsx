// app/index.tsx

import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View
} from 'react-native';

import styles from '../components/uv/styles';

import {
  fetchOpenUv,
  formatLocalTime,
  formatMinutes,
  formatShortHour,
  formatTimer,
  getBackgroundColors,
  getUvMeta,
  isUvCacheFresh,
  loadUvCache,
  saveUvCache,
} from '../components/uv/helpers';

import ChartCard from '../components/uv/ChartCard';
import Header from '../components/uv/Header';
import HeroCard from '../components/uv/HeroCard';
import SmallCards from '../components/uv/SmallCards';

import type { CurrentUvResponse, ForecastPoint, ForecastResponse, LocationCoords } from '../components/uv/types';
import { useExposureTimer } from '../components/uv/useExposureTimer';

const FALLBACK_LOCATION: LocationCoords = {
  latitude: 40.42,
  longitude: -101.78,
  altitude: 1425,
  label: 'Fallback location',
};

const LOW_BURN_DOSE = 0.5; // 50% of the safe exposure time, in minutes, is considered a low burn dose

export default function UvIndexScreen() {
  const [coords, setCoords] = useState<LocationCoords | null>(null);
  const [current, setCurrent] = useState<CurrentUvResponse['result'] | null>(null);
  const [forecast, setForecast] = useState<ForecastPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const uv = current?.uv ?? 0;
  const st3 = current?.safe_exposure_time?.st3;
  const uvMeta = useMemo(() => getUvMeta(uv), [uv]);
  const colors = useMemo(() => getBackgroundColors(uv), [uv]);

  const peakForecast = useMemo(() => {
    if (!forecast.length) return null;
    return forecast.reduce((max, item) => (item.uv > max.uv ? item : max), forecast[0]);
  }, [forecast]);

  // const nextHours = useMemo(() => forecast.slice(0, 6), [forecast]);
const nextHours = useMemo(() => {
  if (!forecast.length || !current?.uv_time) {
    return forecast.slice(0, 6);
  }

  const currentDate = new Date(current.uv_time);
  currentDate.setMinutes(0, 0, 0);
  const currentHourMs = currentDate.getTime();

  const startIndex = forecast.findIndex((point) => {
    const pointDate = new Date(point.uv_time);
    pointDate.setMinutes(0, 0, 0);
    return pointDate.getTime() === currentHourMs;
  });

  if (startIndex === -1) {
    return forecast.slice(0, 6);
  }

  return forecast.slice(startIndex, Math.min(startIndex + 7, forecast.length));
}, [forecast, current?.uv_time]);


  const loadData = useCallback(async (isRefresh = false) => {
  try {
    setError(null);

    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    if (!isRefresh) {
      const cached = await loadUvCache<
        CurrentUvResponse['result'],
        ForecastPoint[],
        LocationCoords
      >();

      if (cached && isUvCacheFresh(cached.savedAt)) {
        setCurrent(cached.current);
        setForecast(cached.forecast);
        setCoords(cached.location);
        return;
      }
    }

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

    await saveUvCache(currentResponse.result, forecastResponse.result, nextLocation);
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Something went wrong');
  } finally {
    setLoading(false);
    setRefreshing(false);
  }
}, []);

  useEffect(() => {
    loadData();
  }, [loadData]);
  
  const lowBurnTime = st3 ? LOW_BURN_DOSE * st3 : null//LOW_BURN_DOSE * st3 : null;
  const { timerSecondsLeft, startExposureTimer, cancelExposureTimer } = useExposureTimer(lowBurnTime);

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
              lowBurnTime={lowBurnTime}
              startExposureTimer={startExposureTimer}
              cancelExposureTimer={cancelExposureTimer}
              formatTimer={formatTimer}
              formatMinutes={formatMinutes}
              styles={styles}
            />

            <SmallCards peakForecast={peakForecast} current={current} formatLocalTime={formatLocalTime} styles={styles} />

            <ChartCard nextHours={nextHours} uv={uv} formatShortHour={formatShortHour} styles={styles} />
          </>
        )}
      </ScrollView>
    </LinearGradient>
  );
}

