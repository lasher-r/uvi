// components/uv/HeroCard.tsx

import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import type { UvStyles } from './styles';
import type { UvMeta } from './types';

type Props = {
  uvMeta: UvMeta;
  uv: number;
  current: any;
  timerSecondsLeft: number | null;
  lowBurnTime?: number | null;
  startExposureTimer: () => void;
  cancelExposureTimer: () => void;
  formatTimer: (s: number) => string;
  formatMinutes: (m?: number | null) => string;
  styles: UvStyles;
};

export default function HeroCard({
  uvMeta,
  uv,
  current,
  timerSecondsLeft,
  lowBurnTime,
  startExposureTimer,
  cancelExposureTimer,
  formatTimer,
  formatMinutes,
  styles,
}: Props) {
  return (
    <BlurView intensity={40} tint="dark" style={styles.heroCard}>
      <Text style={styles.heroLabel}>{uvMeta.label}</Text>
      <Text style={styles.heroValue}>{uv.toFixed(1)}</Text>
      <Text style={styles.heroAdvice}>{uvMeta.advice}</Text>

      <View style={styles.heroMetaRow}>
        <Pressable
          style={[styles.metaPill, timerSecondsLeft ? styles.metaPillActive : null]}
          onPress={timerSecondsLeft ? cancelExposureTimer : startExposureTimer}
        >
          <Ionicons name={timerSecondsLeft ? 'timer' : 'walk'} size={14} color="#fff" />
          <Text style={styles.metaPillText}>
            {timerSecondsLeft != null && timerSecondsLeft > 0
              ? `Timer: ${formatTimer(timerSecondsLeft)}`
              : `Skin type III: ${formatMinutes(lowBurnTime)}`}
          </Text>
        </Pressable>

        <View style={styles.metaPill}>
          <Ionicons name="sunny" size={14} color="#fff" />
          <Text style={styles.metaPillText}>Peak: {current?.uv_max?.toFixed(1) ?? '—'}</Text>
        </View>
      </View>

      <Text style={styles.heroHint}>
        {timerSecondsLeft ? 'Tap timer to cancel' : 'Tap to start timer'}
      </Text>
    </BlurView>
  );
}
