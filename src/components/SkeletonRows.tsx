import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { ThemePalette } from '../utils/theme';

interface SkeletonRowsProps {
  count?: number;
  theme: ThemePalette;
}

export function SkeletonRows({ count = 4, theme }: SkeletonRowsProps) {
  return (
    <View style={[styles.wrap, { backgroundColor: theme.card, borderColor: theme.border }]}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.row,
            idx < count - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border },
          ]}
        >
          <View style={[styles.avatar, { backgroundColor: theme.skeleton }]} />
          <View style={styles.lines}>
            <View style={[styles.lineLg, { backgroundColor: theme.skeleton }]} />
            <View style={[styles.lineSm, { backgroundColor: theme.skeleton }]} />
          </View>
          <View style={[styles.amount, { backgroundColor: theme.skeleton }]} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: 12 },
  avatar: { width: 40, height: 40, borderRadius: 12 },
  lines: { flex: 1, gap: 7 },
  lineLg: { height: 13, width: '48%', borderRadius: 6 },
  lineSm: { height: 10, width: '32%', borderRadius: 5 },
  amount: { height: 14, width: 72, borderRadius: 6 },
});
