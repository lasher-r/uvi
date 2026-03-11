// components/uv/SmallCards.tsx

import { BlurView } from 'expo-blur';
import React from 'react';
import { Text, View } from 'react-native';

import type { UvStyles } from './styles';

const TIME_TO_BURN_CONSTANT = 500 / 3; // from https://www.openuv.io/dashboard?tab=4

type Props = {
  peakForecast?: any | null;
  current?: any | null;
  formatLocalTime: (iso?: string) => string;
  styles: UvStyles;
};

const timeToBurn = (uv: number) => {
    return Math.round(TIME_TO_BURN_CONSTANT / uv);
}

export default function SmallCards({ peakForecast, current, formatLocalTime, styles }: Props) {
  return (
    <View style={styles.grid}>
      <BlurView intensity={28} tint="dark" style={styles.smallCard}>
        <Text style={styles.cardTitle}>Peak today</Text>
        <Text style={styles.cardValue}>{peakForecast?.uv.toFixed(1) ?? '—'}</Text>
        <Text style={styles.cardSub}>{peakForecast ? formatLocalTime(peakForecast.uv_time) + ' ' + timeToBurn(peakForecast.uv) : '—'} min</Text>
      </BlurView>

      <BlurView intensity={28} tint="dark" style={styles.smallCard}>
        <Text style={styles.cardTitle}>Sunrise / Sunset</Text>
        <Text style={styles.cardValueSmall}>
          {formatLocalTime(current?.sun_info?.sun_times?.sunrise)} / {formatLocalTime(current?.sun_info?.sun_times?.sunset)}
        </Text>
        <Text style={styles.cardSub}>Local time</Text>
      </BlurView>
    </View>
  );
}
