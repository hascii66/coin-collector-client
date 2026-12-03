import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatCurrency } from '../utils/format';
import type { AppLanguage } from '../types/settings';
import type { ThemePalette } from '../utils/theme';

export interface BreakdownSlice {
  label: string;
  value: number;
  color: string;
}

interface SpendingBreakdownProps {
  slices: BreakdownSlice[];
  currency: string;
  lang: AppLanguage;
  theme: ThemePalette;
  totalLabel?: string;
}

const SIZE = 148;
const STROKE = 20;
const CENTER = SIZE / 2;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function SpendingBreakdown({
  slices,
  currency,
  lang,
  theme,
  totalLabel = 'Spent',
}: SpendingBreakdownProps) {
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);

  const positive = slices.filter((s) => s.value > 0);
  const total = positive.reduce((sum, s) => sum + s.value, 0);
  if (total <= 0) return null;

  const displaySlices: BreakdownSlice[] =
    positive.length <= 6
      ? positive
      : [
          ...positive.slice(0, 5),
          {
            label: lang === 'th' ? 'อื่นๆ' : 'Other',
            value: positive.slice(5).reduce((sum, s) => sum + s.value, 0),
            color: theme.textMuted,
          },
        ];

  const gap = displaySlices.length > 1 ? 2.5 : 0;
  let cumulativeLen = 0;
  const arcs = displaySlices.map((slice) => {
    const rawLen = (slice.value / total) * CIRCUMFERENCE;
    const dashLen = Math.max(2, rawLen - gap);
    const offset = cumulativeLen;
    cumulativeLen += rawLen;
    return {
      ...slice,
      pct: Math.round((slice.value / total) * 100),
      dashLen,
      offset,
    };
  });

  const activeSlice = selectedLabel ? arcs.find((a) => a.label === selectedLabel) ?? null : null;

  // Render native DOM <svg> on Web (avoids react-native-svg WebShape crash on react-native-web 0.21);
  // lazy-require react-native-svg on iOS/Android.
  const renderRing = () => {
    if (Platform.OS === 'web') {
      return React.createElement(
        'svg',
        { width: SIZE, height: SIZE, viewBox: `0 0 ${SIZE} ${SIZE}` },
        React.createElement(
          'g',
          { transform: `rotate(-90 ${CENTER} ${CENTER})` },
          React.createElement('circle', {
            cx: CENTER,
            cy: CENTER,
            r: RADIUS,
            stroke: theme.surface,
            strokeWidth: STROKE,
            fill: 'none',
          }),
          ...arcs.map((arc) => {
            const dimmed = activeSlice !== null && activeSlice.label !== arc.label;
            return React.createElement('circle', {
              key: arc.label,
              cx: CENTER,
              cy: CENTER,
              r: RADIUS,
              stroke: arc.color,
              strokeWidth: activeSlice?.label === arc.label ? STROKE + 2 : STROKE,
              strokeOpacity: dimmed ? 0.25 : 1,
              strokeDasharray: `${arc.dashLen} ${CIRCUMFERENCE}`,
              strokeDashoffset: -arc.offset,
              strokeLinecap: 'butt',
              fill: 'none',
            });
          })
        )
      );
    }

    const { default: Svg, Circle, G } = require('react-native-svg') as typeof import('react-native-svg');
    return (
      <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <G rotation={-90} origin={`${CENTER}, ${CENTER}`}>
          <Circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            stroke={theme.surface}
            strokeWidth={STROKE}
            fill="none"
          />
          {arcs.map((arc) => {
            const dimmed = activeSlice !== null && activeSlice.label !== arc.label;
            return (
              <Circle
                key={arc.label}
                cx={CENTER}
                cy={CENTER}
                r={RADIUS}
                stroke={arc.color}
                strokeWidth={activeSlice?.label === arc.label ? STROKE + 2 : STROKE}
                strokeOpacity={dimmed ? 0.25 : 1}
                strokeDasharray={`${arc.dashLen} ${CIRCUMFERENCE}`}
                strokeDashoffset={-arc.offset}
                strokeLinecap="butt"
                fill="none"
              />
            );
          })}
        </G>
      </Svg>
    );
  };

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        onPress={() => setSelectedLabel(null)}
        style={styles.donutWrap}
      >
        {renderRing()}

        <View style={styles.centerOverlay} pointerEvents="none">
          <Text numberOfLines={1} style={[styles.centerLabel, { color: theme.textMuted }]}>
            {activeSlice ? activeSlice.label : totalLabel}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[
              styles.centerAmount,
              { color: theme.text, fontVariant: ['tabular-nums'] },
            ]}
          >
            {formatCurrency(activeSlice ? activeSlice.value : total, currency, lang)}
          </Text>
          {activeSlice && (
            <Text
              style={[
                styles.centerPct,
                { color: activeSlice.color, fontVariant: ['tabular-nums'] },
              ]}
            >
              {activeSlice.pct}%
            </Text>
          )}
        </View>
      </Pressable>

      <View style={styles.legendCol}>
        {arcs.map((arc) => {
          const selected = activeSlice?.label === arc.label;
          return (
            <Pressable
              key={arc.label}
              onPress={() => setSelectedLabel((prev) => (prev === arc.label ? null : arc.label))}
              style={[
                styles.legendRow,
                selected && { backgroundColor: theme.surface },
              ]}
            >
              <View style={[styles.dot, { backgroundColor: arc.color }]} />
              <Text numberOfLines={1} style={[styles.legendLabel, { color: theme.text }]}>
                {arc.label}
              </Text>
              <Text
                style={[
                  styles.legendPct,
                  { color: theme.textMuted, fontVariant: ['tabular-nums'] },
                ]}
              >
                {arc.pct}%
              </Text>
              <Text
                style={[
                  styles.legendAmt,
                  { color: theme.textSecondary, fontVariant: ['tabular-nums'] },
                ]}
              >
                {formatCurrency(arc.value, currency, lang)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  donutWrap: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  centerOverlay: {
    position: 'absolute',
    width: SIZE - STROKE * 2 - 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  centerLabel: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  centerAmount: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  centerPct: {
    fontSize: 11,
    fontWeight: '800',
  },
  legendCol: {
    flex: 1,
    minWidth: 180,
    gap: 4,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 10,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    flexShrink: 0,
  },
  legendLabel: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
    minWidth: 0,
  },
  legendPct: {
    fontSize: 12,
    fontWeight: '700',
    minWidth: 32,
    textAlign: 'right',
  },
  legendAmt: {
    fontSize: 12,
    fontWeight: '600',
    minWidth: 64,
    textAlign: 'right',
  },
});
