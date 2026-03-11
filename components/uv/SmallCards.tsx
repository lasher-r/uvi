// components/uv/SmallCards.tsx

import { BlurView } from 'expo-blur';
import React from 'react';
import { Text, View } from 'react-native';

import type { UvStyles } from './styles';

type Props = {
  peakForecast?: any | null;
  current?: any | null;
  formatLocalTime: (iso?: string) => string;
  styles: UvStyles;
};

export default function SmallCards({ peakForecast, current, formatLocalTime, styles }: Props) {
  return (
    <View style={styles.grid}>
      <BlurView intensity={28} tint="dark" style={styles.smallCard}>
        <Text style={styles.cardTitle}>Peak today</Text>
        <Text style={styles.cardValue}>{peakForecast?.uv.toFixed(1) ?? '—'}</Text>
        <Text style={styles.cardSub}>{peakForecast ? formatLocalTime(peakForecast.uv_time) : '—'}</Text>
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
