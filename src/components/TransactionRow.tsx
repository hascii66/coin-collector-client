import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { CategoryIcon } from "./CategoryIcon";
import {
  categoryTintPair,
  resolveCategoryColor,
} from "../utils/categoryColors";
import { formatTransactionAmount } from "../utils/format";
import { getTranslations } from "../utils/i18n";
import { formatSourceAppLabel } from "../types/slip";
import type { AppLanguage } from "../types/settings";
import type { TransactionDTO } from "../types/transaction";
import type { ThemePalette } from "../utils/theme";

interface TransactionRowProps {
  item: TransactionDTO;
  iconKey?: string;
  categoryColor?: string;
  baseCurrency: string;
  lang: AppLanguage;
  theme: ThemePalette;
  selected?: boolean;
  showDivider?: boolean;
  subtitlePrefix?: string;
  onPress: (tx: TransactionDTO) => void;
}

export function TransactionRow({
  item,
  iconKey,
  categoryColor,
  baseCurrency,
  lang,
  theme,
  selected = false,
  showDivider = false,
  subtitlePrefix,
  onPress,
}: TransactionRowProps) {
  const isInc = item.type === "income";
  const formatted = formatTransactionAmount(item, baseCurrency, lang);
  const subText = [subtitlePrefix, item.note].filter(Boolean).join(" · ");
  const resolvedColor = resolveCategoryColor(
    categoryColor,
    iconKey,
    item.category,
    item.type,
  );
  const tint = categoryTintPair(resolvedColor, theme.mode);

  return (
    <Pressable
      onPress={() => onPress(item)}
      style={({ pressed }) => [
        styles.txRow,
        showDivider && {
          borderBottomWidth: 1,
          borderBottomColor: theme.border,
        },
        selected && { backgroundColor: theme.actionSoft },
        pressed && !selected && { backgroundColor: theme.surface },
      ]}
    >
      <View style={[styles.txIconWell, { backgroundColor: tint.bg }]}>
        <CategoryIcon
          icon={iconKey}
          categoryName={item.category}
          type={item.type}
          size={18}
          color={tint.fg}
        />
      </View>

      <View style={styles.txInfo}>
        <View style={styles.categoryRow}>
          <Text
            numberOfLines={1}
            style={[styles.txCategory, { color: theme.text }]}
          >
            {item.category}
          </Text>
          {item.trip_transaction_id ? (
            <View
              style={[styles.tripBadge, { backgroundColor: theme.actionSoft }]}
            >
              <Feather name="map" size={10} color={theme.actionInk} />
              <Text style={[styles.tripBadgeText, { color: theme.actionInk }]}>
                {getTranslations(lang).tripBadge}
              </Text>
            </View>
          ) : null}
          {item.source_app ? (
            <View
              style={[
                styles.tripBadge,
                {
                  backgroundColor: theme.surface,
                  borderWidth: 1,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text
                style={[styles.tripBadgeText, { color: theme.textSecondary }]}
              >
                {formatSourceAppLabel(item.source_app)}
              </Text>
            </View>
          ) : null}
        </View>
        {subText ? (
          <Text
            numberOfLines={1}
            style={[styles.txNote, { color: theme.textSecondary }]}
          >
            {subText}
          </Text>
        ) : null}
      </View>

      <View style={styles.txRight}>
        <View style={styles.amountCol}>
          <Text
            style={[
              styles.txAmount,
              {
                color: isInc ? theme.income : theme.expense,
                fontVariant: ["tabular-nums"],
              },
            ]}
          >
            {formatted.primary}
          </Text>
          {formatted.secondary ? (
            <Text
              style={[
                styles.txConverted,
                { color: theme.textMuted, fontVariant: ["tabular-nums"] },
              ]}
            >
              {formatted.secondary}
            </Text>
          ) : null}
        </View>
        <Feather name="chevron-right" size={14} color={theme.textMuted} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
    minHeight: 64,
  },
  txIconWell: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  txInfo: { flex: 1, minWidth: 0, gap: 2 },
  categoryRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  txCategory: { fontSize: 15, fontWeight: "700", flexShrink: 1 },
  tripBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  tripBadgeText: { fontSize: 10, fontWeight: "800" },
  txNote: { fontSize: 13 },
  txRight: { flexDirection: "row", alignItems: "center", gap: 6 },
  amountCol: { alignItems: "flex-end", gap: 1 },
  txAmount: { fontSize: 15, fontWeight: "800" },
  txConverted: { fontSize: 11, fontWeight: "600" },
});
