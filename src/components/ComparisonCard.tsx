import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { BarChart, type BarItem } from "./BarChart";
import { ShimmerBlock } from "./Shimmer";
import { resolveCategoryColor } from "../utils/categoryColors";
import { formatCurrency } from "../utils/format";
import type { ComparisonViewModel } from "../hooks/useComparison";
import type { ComparisonKind, ComparisonMode } from "../types/report";
import type { AppLanguage } from "../types/settings";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";

interface ComparisonCardProps {
  vm: ComparisonViewModel;
  mode: ComparisonMode;
  currency: string;
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
}

function formatPct(pct: number | null, fallback: string): string {
  if (pct === null || !Number.isFinite(pct)) return fallback;
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}%`;
}

export function ComparisonCard({
  vm,
  mode,
  currency,
  lang,
  theme,
  t,
}: ComparisonCardProps) {
  const categoryBars = useMemo<BarItem[]>(() => {
    if (!vm.data) return [];
    return vm.data.categories.slice(0, 6).map((c) => {
      const sign = c.delta > 0 ? "+" : c.delta < 0 ? "-" : "";
      const pctStr = formatPct(c.delta_pct, t.noPreviousData);
      const color = resolveCategoryColor(c.color, undefined, c.name, c.type);
      return {
        label: c.name,
        value: Math.abs(c.delta) || c.current,
        displayValue: `${sign}${formatCurrency(Math.abs(c.delta), currency, lang)} (${pctStr})`,
        color,
      };
    });
  }, [vm.data, currency, lang, t.noPreviousData]);

  const metrics = useMemo(() => {
    if (!vm.data) return [];
    const { current, delta, delta_pct } = vm.data;
    return [
      {
        key: "income",
        label: t.moneyIn,
        current: current.income,
        delta: delta.income,
        pct: delta_pct.income,
        goodWhenUp: true,
      },
      {
        key: "expense",
        label: t.moneyOut,
        current: current.expense,
        delta: delta.expense,
        pct: delta_pct.expense,
        goodWhenUp: false,
      },
      {
        key: "net",
        label: t.netBalance,
        current: current.net,
        delta: delta.net,
        pct: delta_pct.net,
        goodWhenUp: true,
      },
    ];
  }, [vm.data, t]);

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.titleCol}>
          <Text style={[styles.title, { color: theme.text }]}>
            {t.comparisonTitle}
          </Text>
          {vm.data && (
            <Text style={[styles.periodSub, { color: theme.textMuted }]}>
              {vm.data.period} {t.compareVs} {vm.data.comparison_period}
            </Text>
          )}
        </View>

        {mode === "month" ? (
          <View style={[styles.toggle, { backgroundColor: theme.surface }]}>
            {(
              [
                { key: "prev", label: t.compareMoM },
                { key: "yoy", label: t.compareYoY },
              ] as { key: ComparisonKind; label: string }[]
            ).map((opt) => {
              const active = vm.compare === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  accessibilityRole="button"
                  onPress={() => vm.setCompare(opt.key)}
                  style={[
                    styles.toggleBtn,
                    active && {
                      backgroundColor: theme.card,
                      borderColor: theme.border,
                      borderWidth: 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.toggleText,
                      { color: active ? theme.actionInk : theme.textMuted },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View
            style={[styles.yoyBadge, { backgroundColor: theme.actionSoft }]}
          >
            <Text style={[styles.yoyBadgeText, { color: theme.actionInk }]}>
              {t.compareYoY}
            </Text>
          </View>
        )}
      </View>

      {vm.error ? (
        <Text style={[styles.errText, { color: theme.expense }]}>
          {vm.error}
        </Text>
      ) : vm.loading || !vm.data ? (
        <View style={styles.shimmerWrap}>
          <View style={styles.tilesRow}>
            {[0, 1, 2].map((i) => (
              <View
                key={i}
                style={[
                  styles.tile,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <ShimmerBlock
                  theme={theme}
                  width={54}
                  height={10}
                  borderRadius={5}
                />
                <ShimmerBlock
                  theme={theme}
                  width="78%"
                  height={16}
                  borderRadius={6}
                />
                <ShimmerBlock
                  theme={theme}
                  width="60%"
                  height={11}
                  borderRadius={5}
                />
              </View>
            ))}
          </View>
          <ShimmerBlock
            theme={theme}
            width="100%"
            height={8}
            borderRadius={99}
          />
          <ShimmerBlock
            theme={theme}
            width="76%"
            height={8}
            borderRadius={99}
          />
        </View>
      ) : (
        <>
          <View style={styles.tilesRow}>
            {metrics.map((m) => {
              const up = m.delta > 0;
              const down = m.delta < 0;
              const isGood = m.delta === 0 ? null : m.goodWhenUp ? up : down;
              const deltaColor =
                isGood === null
                  ? theme.textMuted
                  : isGood
                    ? theme.income
                    : theme.expense;
              const iconName: React.ComponentProps<typeof Feather>["name"] = up
                ? "arrow-up-right"
                : down
                  ? "arrow-down-right"
                  : "minus";

              return (
                <View
                  key={m.key}
                  style={[
                    styles.tile,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[styles.tileLabel, { color: theme.textSecondary }]}
                  >
                    {m.label}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.tileVal,
                      { color: theme.text, fontVariant: ["tabular-nums"] },
                    ]}
                  >
                    {formatCurrency(m.current, currency, lang)}
                  </Text>
                  <View style={styles.deltaRow}>
                    <Feather name={iconName} size={12} color={deltaColor} />
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.deltaText,
                        { color: deltaColor, fontVariant: ["tabular-nums"] },
                      ]}
                    >
                      {formatPct(m.pct, t.noPreviousData)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>

          {categoryBars.length > 0 && (
            <View style={styles.barsSection}>
              <Text style={[styles.subTitle, { color: theme.textSecondary }]}>
                {t.categoryChangesTitle}
              </Text>
              <BarChart
                items={categoryBars}
                currency={currency}
                lang={lang}
                theme={theme}
                emptyText={t.emptyReport}
              />
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 14 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    flexWrap: "wrap",
  },
  titleCol: { gap: 2 },
  title: { fontSize: 15, fontWeight: "700" },
  periodSub: { fontSize: 12, fontWeight: "600" },
  toggle: { flexDirection: "row", borderRadius: 10, padding: 3, gap: 2 },
  toggleBtn: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  toggleText: { fontSize: 12, fontWeight: "700" },
  yoyBadge: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  yoyBadgeText: { fontSize: 11, fontWeight: "800" },
  errText: { fontSize: 13, fontWeight: "600" },
  shimmerWrap: { gap: 10 },
  tilesRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  tile: {
    flex: 1,
    minWidth: 100,
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 4,
  },
  tileLabel: { fontSize: 11, fontWeight: "700" },
  tileVal: { fontSize: 15, fontWeight: "800" },
  deltaRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  deltaText: { fontSize: 11, fontWeight: "700" },
  barsSection: { gap: 10, paddingTop: 4 },
  subTitle: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
});
