// components/uv/ChartCard.tsx

import { BlurView } from 'expo-blur';
import React from 'react';
import { Text, View } from 'react-native';

import type { UvStyles } from './styles';
import type { ForecastPoint } from './types';

type Props = {
  nextHours: ForecastPoint[];
  uv: number;
  formatShortHour: (iso: string) => string;
  styles: UvStyles;
};

export default function ChartCard({ nextHours: nextHours, uv, formatShortHour, styles }: Props) {
  return (
    <BlurView intensity={28} tint="dark" style={styles.chartCard}>
      <View style={styles.chartHeaderRow}>
        <Text style={styles.chartTitle}>Today’s UV curve</Text>
        <Text style={styles.chartSubtitle}>Next hours</Text>
      </View>

      <View style={styles.sparkRow}>
        {nextHours.map((point, index) => {
          const height = Math.max(10, point.uv * 22);
          const active = Math.abs(point.uv - uv) < 0.25;

          return (
            <View key={`${point.uv_time}-${index}`} style={styles.sparkItem}>
              <Text style={styles.sparkValue}>{point.uv.toFixed(1)}</Text>
              <View style={[styles.sparkBar, { height }, active && styles.sparkBarActive]} />
              <Text style={styles.sparkTime}>{formatShortHour(point.uv_time)}</Text>
            </View>
          );
        })}
      </View>
    </BlurView>
  );
}
