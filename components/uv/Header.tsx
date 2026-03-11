// components/uv/Header.tsx

import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import type { UvStyles } from './styles';

type Props = {
  label?: string | null;
  onRefresh: () => void;
  styles: UvStyles;
};

export default function Header({ label, onRefresh, styles }: Props) {
  return (
    <View style={styles.headerRow}>
      <View>
        <Text style={styles.eyebrow}>UV INDEX</Text>
        <Text style={styles.location}>{label ?? 'Locating...'}</Text>
      </View>

      <Pressable style={styles.refreshButton} onPress={onRefresh}>
        <Ionicons name="refresh" size={18} color="#fff" />
      </Pressable>
    </View>
  );
}
