import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ThemePalette } from '../utils/theme';

export interface ColumnMonthItem {
  shortLabel: string;
  income: number;
  expense: number;
}

interface CashflowColumnChartProps {
  items: ColumnMonthItem[];
  incomeLabel: string;
  expenseLabel: string;
  theme: ThemePalette;
}

const MAX_BAR_HEIGHT = 112;

export function CashflowColumnChart({
  items,
  incomeLabel,
  expenseLabel,
  theme,
}: CashflowColumnChartProps) {
  const maxVal = Math.max(1, ...items.map((it) => Math.max(it.income, it.expense)));
  const hasAny = items.some((it) => it.income > 0 || it.expense > 0);
  if (!hasAny) return null;

  return (
    <View style={styles.wrap}>
      <View style={styles.legendRow}>
        <View style={styles.legendChip}>
          <View style={[styles.dot, { backgroundColor: theme.income }]} />
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>{incomeLabel}</Text>
        </View>
        <View style={styles.legendChip}>
          <View style={[styles.dot, { backgroundColor: theme.expense }]} />
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>{expenseLabel}</Text>
        </View>
      </View>

      <View style={[styles.chartArea, { borderBottomColor: theme.border }]}>
        {items.map((m) => {
          const incH = m.income > 0 ? Math.max(6, Math.round((m.income / maxVal) * MAX_BAR_HEIGHT)) : 2;
          const expH = m.expense > 0 ? Math.max(6, Math.round((m.expense / maxVal) * MAX_BAR_HEIGHT)) : 2;
          return (
            <View key={m.shortLabel} style={styles.col}>
              <View style={styles.barsPair}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: incH,
                      backgroundColor: m.income > 0 ? theme.income : theme.surface,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.bar,
                    {
                      height: expH,
                      backgroundColor: m.expense > 0 ? theme.expense : theme.surface,
                    },
                  ]}
                />
              </View>
              <Text numberOfLines={1} style={[styles.colLabel, { color: theme.textMuted }]}>
                {m.shortLabel}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  legendRow: { flexDirection: 'row', gap: 14 },
  legendChip: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  legendText: { fontSize: 12, fontWeight: '700' },
  chartArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: MAX_BAR_HEIGHT + 28,
    paddingTop: 8,
    borderBottomWidth: 1,
    gap: 4,
  },
  col: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  barsPair: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    height: MAX_BAR_HEIGHT,
  },
  bar: {
    width: 8,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  colLabel: {
    fontSize: 10,
    fontWeight: '700',
    paddingBottom: 4,
  },
});
