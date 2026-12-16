import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { formatCurrency } from "../utils/format";
import { formatShortDate, type Translations } from "../utils/i18n";
import type { AppLanguage } from "../types/settings";
import type { TripMember, TripTransaction } from "../types/trip";
import type { ThemePalette } from "../utils/theme";

interface TripTransactionRowProps {
  item: TripTransaction;
  tripBaseCurrency: string;
  displayCurrency: string;
  displayAmount: number;
  members: TripMember[];
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
  showDivider?: boolean;
  onPress: (tx: TripTransaction) => void;
}

function initialsOf(name: string | undefined): string {
  const clean = (name || "?").trim();
  return clean.slice(0, 2).toUpperCase();
}

export function TripTransactionRow({
  item,
  tripBaseCurrency,
  displayCurrency,
  displayAmount,
  members,
  lang,
  theme,
  t,
  showDivider = false,
  onPress,
}: TripTransactionRowProps) {
  const [showBaseTooltip, setShowBaseTooltip] = useState(false);
  const isInc = item.type === "income";
  const sign = isInc ? "+" : "-";
  const primaryText = `${sign}${formatCurrency(item.original_amount, item.currency, lang)}`;
  const showSecondary =
    item.currency.toUpperCase() !== displayCurrency.toUpperCase() ||
    Math.abs(displayAmount - item.original_amount) > 0.009;
  const secondaryText = showSecondary
    ? `≈ ${formatCurrency(displayAmount, displayCurrency, lang)}`
    : null;

  const paidByMember = members.find((m) => m.user_id === item.paid_by_user_id);
  const paidByName =
    paidByMember?.display_name ||
    paidByMember?.invited_email ||
    t.tripMemberFallback;
  const recorderName = item.recorder_name || t.tripMemberFallback;

  return (
    <Pressable
      onPress={() => onPress(item)}
      onLongPress={() => setShowBaseTooltip((v) => !v)}
      style={({ pressed }) => [
        styles.row,
        showDivider && {
          borderBottomWidth: 1,
          borderBottomColor: theme.border,
        },
        pressed && { backgroundColor: theme.surface },
      ]}
    >
      <View style={styles.avatars}>
        <View
          style={[
            styles.avatar,
            { backgroundColor: theme.actionSoft, borderColor: theme.card },
          ]}
        >
          <Text style={[styles.avatarText, { color: theme.actionInk }]}>
            {initialsOf(recorderName)}
          </Text>
        </View>
        {item.paid_by_user_id !== item.user_id && (
          <View
            style={[
              styles.avatar,
              styles.avatarOverlap,
              { backgroundColor: theme.warningBg, borderColor: theme.card },
            ]}
          >
            <Text style={[styles.avatarText, { color: theme.warningText }]}>
              {initialsOf(paidByName)}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.info}>
        <Text numberOfLines={1} style={[styles.title, { color: theme.text }]}>
          {item.note || formatShortDate(item.date, lang)}
        </Text>
        <Text
          numberOfLines={1}
          style={[styles.sub, { color: theme.textSecondary }]}
        >
          {formatShortDate(item.date, lang)} · {t.paidByLabel}: {paidByName}
        </Text>
        {showBaseTooltip && (
          <Text style={[styles.tooltip, { color: theme.textMuted }]}>
            {t.tripBaseHint}:{" "}
            {formatCurrency(item.base_amount, tripBaseCurrency, lang)}
          </Text>
        )}
      </View>

      <View style={styles.amountCol}>
        <Text
          style={[
            styles.primaryAmt,
            {
              color: isInc ? theme.income : theme.expense,
              fontVariant: ["tabular-nums"],
            },
          ]}
        >
          {primaryText}
        </Text>
        {secondaryText ? (
          <Text
            style={[
              styles.secondaryAmt,
              { color: theme.textMuted, fontVariant: ["tabular-nums"] },
            ]}
          >
            {secondaryText}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  avatars: { flexDirection: "row", alignItems: "center", minWidth: 38 },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarOverlap: { marginLeft: -12 },
  avatarText: { fontSize: 11, fontWeight: "800" },
  info: { flex: 1, minWidth: 0, gap: 2 },
  title: { fontSize: 14, fontWeight: "700" },
  sub: { fontSize: 12 },
  tooltip: { fontSize: 11, fontWeight: "600" },
  amountCol: { alignItems: "flex-end", gap: 1 },
  primaryAmt: { fontSize: 14, fontWeight: "800" },
  secondaryAmt: { fontSize: 11, fontWeight: "600" },
});
