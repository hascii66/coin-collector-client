import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { formatCurrency } from "../utils/format";
import type { AppLanguage } from "../types/settings";
import type { ThemePalette } from "../utils/theme";

export interface BarItem {
  label: string;
  income?: number;
  expense?: number;
  value?: number;
  sharePct?: number;
  displayValue?: string;
  color?: string;
}

interface BarChartProps {
  items: BarItem[];
  currency: string;
  lang: AppLanguage;
  theme: ThemePalette;
  emptyText: string;
}

export function BarChart({
  items,
  currency,
  lang,
  theme,
  emptyText,
}: BarChartProps) {
  if (items.length === 0) {
    return (
      <Text style={[styles.empty, { color: theme.textMuted }]}>
        {emptyText}
      </Text>
    );
  }

  const maxVal = Math.max(
    1,
    ...items.map((it) =>
      Math.max(it.value ?? 0, it.income ?? 0, it.expense ?? 0),
    ),
  );

  return (
    <View style={styles.container}>
      {items.map((item) => {
        if (item.value !== undefined) {
          const pct = Math.min(
            100,
            Math.max(2, Math.round((item.value / maxVal) * 100)),
          );
          return (
            <View key={item.label} style={styles.row}>
              <View style={styles.rowHeader}>
                <Text style={[styles.label, { color: theme.text }]}>
                  {item.label}
                </Text>
                <Text
                  style={[
                    styles.amount,
                    {
                      color: theme.textSecondary,
                      fontVariant: ["tabular-nums"],
                    },
                  ]}
                >
                  {item.displayValue ??
                    `${formatCurrency(item.value, currency, lang)}${
                      item.sharePct !== undefined
                        ? `  ·  ${item.sharePct}%`
                        : ""
                    }`}
                </Text>
              </View>
              <View style={[styles.track, { backgroundColor: theme.surface }]}>
                <View
                  style={[
                    styles.bar,
                    {
                      width: `${pct}%`,
                      backgroundColor: item.color ?? theme.action,
                    },
                  ]}
                />
              </View>
            </View>
          );
        }

        const incVal = item.income ?? 0;
        const expVal = item.expense ?? 0;
        const incPct =
          incVal > 0
            ? Math.min(100, Math.max(2, Math.round((incVal / maxVal) * 100)))
            : 0;
        const expPct =
          expVal > 0
            ? Math.min(100, Math.max(2, Math.round((expVal / maxVal) * 100)))
            : 0;

        return (
          <View key={item.label} style={styles.row}>
            <View style={styles.rowHeader}>
              <Text style={[styles.label, { color: theme.text }]}>
                {item.label}
              </Text>
              <Text
                style={[
                  styles.amount,
                  { color: theme.textSecondary, fontVariant: ["tabular-nums"] },
                ]}
              >
                +{formatCurrency(incVal, currency, lang)} / -
                {formatCurrency(expVal, currency, lang)}
              </Text>
            </View>
            <View style={[styles.track, { backgroundColor: theme.surface }]}>
              <View
                style={[
                  styles.bar,
                  { width: `${incPct}%`, backgroundColor: theme.income },
                ]}
              />
            </View>
            <View
              style={[
                styles.track,
                { backgroundColor: theme.surface, marginTop: 4 },
              ]}
            >
              <View
                style={[
                  styles.bar,
                  { width: `${expPct}%`, backgroundColor: theme.expense },
                ]}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  empty: { textAlign: "center", paddingVertical: 24, fontSize: 14 },
  row: { gap: 6 },
  rowHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  label: { fontSize: 14, fontWeight: "600", flexShrink: 1 },
  amount: { fontSize: 13, fontWeight: "600" },
  track: { height: 9, borderRadius: 99, overflow: "hidden" },
  bar: { height: 9, borderRadius: 99 },
});
