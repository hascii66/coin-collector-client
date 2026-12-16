import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { BottomSheet } from "./BottomSheet";
import { CategoryIcon } from "./CategoryIcon";
import { SkeletonRows } from "./SkeletonRows";
import {
  pendingItemKey,
  type RecurringPendingViewModel,
} from "../hooks/useRecurringPending";
import {
  categoryTintPair,
  resolveCategoryColor,
} from "../utils/categoryColors";
import { formatCurrency } from "../utils/format";
import { formatShortDate, type Translations } from "../utils/i18n";
import type { CategoryDTO } from "../types/category";
import type { AppLanguage } from "../types/settings";
import type { ThemePalette } from "../utils/theme";

interface PendingRecurringSheetProps {
  vm: RecurringPendingViewModel;
  categories: CategoryDTO[];
  currency: string;
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
}

const SNOOZE_PRESETS = [1, 3, 7] as const;

export function PendingRecurringSheet({
  vm,
  categories,
  currency,
  lang,
  theme,
  t,
}: PendingRecurringSheetProps) {
  const catById = useMemo(() => {
    const map = new Map<string, CategoryDTO>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const isBulkBusy =
    vm.busyKey === "bulk:confirm" || vm.busyKey === "bulk:skip";

  return (
    <BottomSheet
      visible={vm.sheetOpen}
      title={`${t.pendingSheetTitle}${vm.pendingCount > 0 ? ` (${vm.pendingCount})` : ""}`}
      closeLabel={t.done}
      theme={theme}
      onClose={vm.closeSheet}
    >
      {vm.error && (
        <View
          style={[styles.errBanner, { backgroundColor: theme.expenseSoft }]}
        >
          <Feather name="alert-circle" size={14} color={theme.expense} />
          <Text style={[styles.errText, { color: theme.expense }]}>
            {vm.error}
          </Text>
        </View>
      )}

      {vm.items.length > 0 && (
        <View style={styles.bulkRow}>
          <Pressable
            accessibilityRole="button"
            disabled={isBulkBusy}
            onPress={() => void vm.confirmAll()}
            style={[
              styles.bulkBtn,
              { backgroundColor: theme.action, opacity: isBulkBusy ? 0.6 : 1 },
            ]}
          >
            <Feather name="check-circle" size={14} color={theme.actionText} />
            <Text style={[styles.bulkBtnText, { color: theme.actionText }]}>
              {t.confirmAll}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={isBulkBusy}
            onPress={() => void vm.skipAll()}
            style={[
              styles.bulkBtn,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderWidth: 1,
                opacity: isBulkBusy ? 0.6 : 1,
              },
            ]}
          >
            <Feather
              name="skip-forward"
              size={14}
              color={theme.textSecondary}
            />
            <Text style={[styles.bulkBtnText, { color: theme.text }]}>
              {t.skipAll}
            </Text>
          </Pressable>
        </View>
      )}

      {vm.loading ? (
        <SkeletonRows count={4} theme={theme} />
      ) : vm.items.length === 0 ? (
        <Text style={[styles.empty, { color: theme.textMuted }]}>
          {t.emptyRecurringTitle}
        </Text>
      ) : (
        <View style={styles.list}>
          {vm.items.map((item) => {
            const key = pendingItemKey(item);
            const rowBusy = isBulkBusy || vm.busyKey === key;
            const cat = catById.get(item.category_id);
            const catName = cat?.name ?? t.recurringShort;
            const isInc = item.type === "income";
            const tint = categoryTintPair(
              resolveCategoryColor(cat?.color, cat?.icon, catName, item.type),
              theme.mode,
            );

            return (
              <View
                key={key}
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <View style={styles.cardTop}>
                  <View style={[styles.iconWell, { backgroundColor: tint.bg }]}>
                    <CategoryIcon
                      icon={cat?.icon}
                      categoryName={catName}
                      type={item.type}
                      size={17}
                      color={tint.fg}
                    />
                  </View>
                  <View style={styles.meta}>
                    <View style={styles.titleRow}>
                      <Text
                        numberOfLines={1}
                        style={[styles.title, { color: theme.text }]}
                      >
                        {item.note || catName}
                      </Text>
                      {item.snoozed && (
                        <View
                          style={[
                            styles.badge,
                            { backgroundColor: theme.warningBg },
                          ]}
                        >
                          <Text
                            style={[
                              styles.badgeText,
                              { color: theme.warningText },
                            ]}
                          >
                            {t.snoozedBadge}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.sub, { color: theme.textSecondary }]}>
                      {catName} · {formatShortDate(item.effective_date, lang)}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.amount,
                      {
                        color: isInc ? theme.income : theme.expense,
                        fontVariant: ["tabular-nums"],
                      },
                    ]}
                  >
                    {isInc ? "+" : "-"}
                    {formatCurrency(
                      item.base_amount || item.amount,
                      currency,
                      lang,
                    )}
                  </Text>
                </View>

                <View style={styles.actionRow}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={rowBusy}
                    onPress={() => void vm.confirmOne(item)}
                    style={[
                      styles.pill,
                      {
                        backgroundColor: theme.actionSoft,
                        borderColor: theme.actionInk,
                      },
                    ]}
                  >
                    <Text style={[styles.pillText, { color: theme.actionInk }]}>
                      {t.confirmBtn}
                    </Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    disabled={rowBusy}
                    onPress={() => void vm.skipOne(item)}
                    style={[
                      styles.pill,
                      {
                        backgroundColor: theme.card,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.pillText, { color: theme.textSecondary }]}
                    >
                      {t.skipBtn}
                    </Text>
                  </Pressable>

                  {SNOOZE_PRESETS.map((d) => (
                    <Pressable
                      key={d}
                      accessibilityRole="button"
                      disabled={rowBusy}
                      onPress={() => void vm.snoozeOne(item, d)}
                      style={[
                        styles.pill,
                        {
                          backgroundColor: theme.card,
                          borderColor: theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.pillText, { color: theme.textMuted }]}
                      >
                        {t.snoozeBtn} +{d}{t.daysShort}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  errBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
  },
  errText: { fontSize: 12, fontWeight: "600", flex: 1 },
  bulkRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  bulkBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 11,
    paddingVertical: 10,
  },
  bulkBtnText: { fontSize: 13, fontWeight: "800" },
  empty: { textAlign: "center", paddingVertical: 24, fontSize: 14 },
  list: { gap: 10 },
  card: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 10 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconWell: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  meta: { flex: 1, minWidth: 0, gap: 2 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { fontSize: 14, fontWeight: "700", flexShrink: 1 },
  badge: { borderRadius: 99, paddingHorizontal: 7, paddingVertical: 2 },
  badgeText: { fontSize: 10, fontWeight: "800" },
  sub: { fontSize: 12 },
  amount: { fontSize: 14, fontWeight: "800" },
  actionRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  pill: {
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pillText: { fontSize: 11, fontWeight: "700" },
});
