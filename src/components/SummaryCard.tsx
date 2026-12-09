import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { formatCurrency } from "../utils/format";
import type { AppLanguage } from "../types/settings";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";

interface SummaryCardProps {
  income: number;
  expense: number;
  balance: number;
  currency: string;
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
  subtitle?: string;
  incomeCount?: number;
  expenseCount?: number;
  isDesktop?: boolean;
}

export function SummaryCard({
  income,
  expense,
  balance,
  currency,
  lang,
  theme,
  t,
  subtitle,
  incomeCount,
  expenseCount,
  isDesktop = false,
}: SummaryCardProps) {
  const countLabel = (n: number) =>
    `${n} ${n === 1 ? t.entrySingle : t.entryPlural}`;

  const isDark = theme.mode === "dark";
  // Calm deep ocean-teal hero anchored to Pantone Aqua Splash (#85CCD1); high contrast in both modes.
  const heroBg = isDark ? "#122427" : "#13373B";
  const heroBorder = isDark ? "#214046" : "#1E4C52";
  const tileBg = isDark
    ? "rgba(255, 255, 255, 0.06)"
    : "rgba(255, 255, 255, 0.09)";
  const labelInk = "#A5D8DC";
  const subInk = "#86B9BE";
  const primaryInk = "#F4FAFA";
  const incomeInk = "#5CE09B";
  const expenseInk = "#FF9393";

  let insightText = t.insightSpentSummary;
  let savePct: number | null = null;
  if (income > 0 && balance >= 0) {
    savePct = Math.min(100, Math.max(0, Math.round((balance / income) * 100)));
    insightText = `${t.insightSavedPrefix} ${savePct}% ${t.insightSavedSuffix}`;
  } else if (income > 0 && balance < 0) {
    const overPct = Math.round(((expense - income) / income) * 100);
    insightText = `${t.insightOverspentPrefix} ${overPct}%`;
  }

  return (
    <View
      style={[
        styles.heroCard,
        isDesktop && styles.heroCardDesktop,
        { backgroundColor: heroBg, borderColor: heroBorder },
      ]}
    >
      <View
        style={[styles.balanceBlock, isDesktop && styles.balanceBlockDesktop]}
      >
        <View style={styles.balanceHeader}>
          <View style={styles.heroLabelRow}>
            <View
              style={[
                styles.luckyAccentDot,
                { backgroundColor: balance >= 0 ? theme.lucky : expenseInk },
              ]}
            />
            <Text style={[styles.heroLabel, { color: labelInk }]}>
              {t.netBalance}
            </Text>
          </View>
          {subtitle ? (
            <Text style={[styles.periodPill, { color: subInk }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <Text
          style={[
            styles.primaryValue,
            { color: primaryInk, fontVariant: ["tabular-nums"] },
          ]}
        >
          {formatCurrency(balance, currency, lang)}
        </Text>

        <View style={styles.insightRow}>
          <Feather
            name={balance >= 0 ? "trending-up" : "trending-down"}
            size={14}
            color={balance >= 0 ? "#85CCD1" : expenseInk}
          />
          <Text
            style={[
              styles.insightText,
              { color: balance >= 0 ? "#CBECEF" : expenseInk },
            ]}
          >
            {insightText}
          </Text>
        </View>

        {savePct !== null && (
          <View style={styles.saveTrack}>
            <View
              style={[
                styles.saveFill,
                {
                  width: `${savePct}%`,
                  backgroundColor: savePct >= 20 ? theme.lucky : "#85CCD1",
                },
              ]}
            />
          </View>
        )}
      </View>

      <View style={[styles.metricsRow, isDesktop && styles.metricsRowDesktop]}>
        <View style={[styles.metricTile, { backgroundColor: tileBg }]}>
          <View style={styles.metricTop}>
            <View
              style={[
                styles.dotBadge,
                { backgroundColor: "rgba(92, 224, 155, 0.18)" },
              ]}
            >
              <Feather name="arrow-down-left" size={13} color={incomeInk} />
            </View>
            <Text style={[styles.metricLabel, { color: labelInk }]}>
              {t.moneyIn}
            </Text>
          </View>
          <Text
            numberOfLines={1}
            style={[
              styles.metricValue,
              { color: incomeInk, fontVariant: ["tabular-nums"] },
            ]}
          >
            +{formatCurrency(income, currency, lang)}
          </Text>
          {incomeCount !== undefined ? (
            <Text style={[styles.metricSub, { color: subInk }]}>
              {countLabel(incomeCount)}
            </Text>
          ) : null}
        </View>

        <View style={[styles.metricTile, { backgroundColor: tileBg }]}>
          <View style={styles.metricTop}>
            <View
              style={[
                styles.dotBadge,
                { backgroundColor: "rgba(255, 147, 147, 0.18)" },
              ]}
            >
              <Feather name="arrow-up-right" size={13} color={expenseInk} />
            </View>
            <Text style={[styles.metricLabel, { color: labelInk }]}>
              {t.moneyOut}
            </Text>
          </View>
          <Text
            numberOfLines={1}
            style={[
              styles.metricValue,
              { color: expenseInk, fontVariant: ["tabular-nums"] },
            ]}
          >
            -{formatCurrency(expense, currency, lang)}
          </Text>
          {expenseCount !== undefined ? (
            <Text style={[styles.metricSub, { color: subInk }]}>
              {countLabel(expenseCount)}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 14,
    marginBottom: 14,
  },
  heroCardDesktop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 22,
    paddingVertical: 20,
    gap: 20,
  },
  balanceBlock: { gap: 4 },
  balanceBlockDesktop: { flex: 1.2 },
  balanceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  heroLabelRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  luckyAccentDot: { width: 7, height: 7, borderRadius: 4 },
  heroLabel: { fontSize: 13, fontWeight: "700" },
  periodPill: { fontSize: 11, fontWeight: "600" },
  primaryValue: {
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.7,
    marginTop: 2,
  },
  insightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
  },
  insightText: { fontSize: 12, fontWeight: "600" },
  saveTrack: {
    height: 4,
    borderRadius: 99,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    overflow: "hidden",
    marginTop: 6,
  },
  saveFill: {
    height: 4,
    borderRadius: 99,
    backgroundColor: "#85CCD1",
  },
  metricsRow: { flexDirection: "row", gap: 10 },
  metricsRowDesktop: { flex: 1.3 },
  metricTile: {
    flex: 1,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 11,
    gap: 5,
  },
  metricTop: { flexDirection: "row", alignItems: "center", gap: 6 },
  dotBadge: {
    width: 22,
    height: 22,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  metricLabel: { fontSize: 12, fontWeight: "600" },
  metricValue: { fontSize: 17, fontWeight: "800", letterSpacing: -0.3 },
  metricSub: { fontSize: 11, fontWeight: "600" },
});
