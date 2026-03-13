// components/uv/useExposureTimer.ts

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform } from 'react-native';
import {
    cancelStoredExposureNotification,
    EXPOSURE_TIMER_END_KEY,
    EXPOSURE_TIMER_NOTIFICATION_ID_KEY,
} from './helpers';

const EXPOSURE_TIMER_CHANNEL_ID = 'exposure-timer';

export function useExposureTimer(st3?: number | null) {
  const [timerEndTime, setTimerEndTime] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  const timerSecondsLeft =
    timerEndTime != null ? Math.max(0, Math.ceil((timerEndTime - now) / 1000)) : null;

  useEffect(() => {
    const prepareNotifications = async () => {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(EXPOSURE_TIMER_CHANNEL_ID, {
          name: 'Exposure Timer',
          importance: Notifications.AndroidImportance.MAX,
          sound: 'default',
          vibrationPattern: [0, 250, 250, 250],
          lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
        });
      }
    };

    prepareNotifications();
  }, []);

  const startExposureTimer = useCallback(async () => {
    if (st3 == null || st3 <= 0) {
      Alert.alert('Timer unavailable', 'Safe exposure time is not available right now.');
      return;
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(EXPOSURE_TIMER_CHANNEL_ID, {
        name: 'Exposure Timer',
        importance: Notifications.AndroidImportance.MAX,
        sound: 'default',
        vibrationPattern: [0, 250, 250, 250],
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      });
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

    const endTime = Date.now() + st3 * 60 * 1000;

    await cancelStoredExposureNotification();

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'UV timer finished',
        body: 'Your low-burn exposure timer has ended.',
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(endTime),
        channelId: EXPOSURE_TIMER_CHANNEL_ID,
      },
    });

    await AsyncStorage.setItem(EXPOSURE_TIMER_END_KEY, String(endTime));
    await AsyncStorage.setItem(EXPOSURE_TIMER_NOTIFICATION_ID_KEY, notificationId);

    setTimerEndTime(endTime);
    setNow(Date.now());
  }, [st3]);

  const cancelExposureTimer = useCallback(async () => {
    await cancelStoredExposureNotification();
    await AsyncStorage.removeItem(EXPOSURE_TIMER_END_KEY);
    await AsyncStorage.removeItem(EXPOSURE_TIMER_NOTIFICATION_ID_KEY);
    setTimerEndTime(null);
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
  }, [cancelExposureTimer]);

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const clearExpiredTimer = async () => {
      if (timerEndTime == null || timerEndTime > now) return;

      await AsyncStorage.removeItem(EXPOSURE_TIMER_END_KEY);
      await AsyncStorage.removeItem(EXPOSURE_TIMER_NOTIFICATION_ID_KEY);
      setTimerEndTime(null);
    };

    clearExpiredTimer();
  }, [timerEndTime, now]);

  return {
    timerSecondsLeft,
    startExposureTimer,
    cancelExposureTimer,
  };
}