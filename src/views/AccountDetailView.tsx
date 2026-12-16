import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { AppButton, AppCard, AppChip } from "../components/common";
import { SkeletonRows } from "../components/SkeletonRows";
import { TransactionRow } from "../components/TransactionRow";
import { useAccountDetail } from "../hooks/useAccountDetail";
import { useDisplayCurrencyForAccount } from "../hooks/useDisplayCurrencyForAccount";
import type { CategoryDTO } from "../types/category";
import type { AppLanguage } from "../types/settings";
import type { TransactionDTO } from "../types/transaction";
import { categoryTintPair } from "../utils/categoryColors";
import { formatCurrency } from "../utils/format";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";

interface AccountDetailViewProps {
  accountId: string;
  baseCurrency: string;
  categories?: CategoryDTO[];
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
  isDesktop?: boolean;
  onBack: () => void;
  onSelectTransaction?: (tx: TransactionDTO) => void;
}

export function AccountDetailView({
  accountId,
  baseCurrency,
  categories = [],
  lang,
  theme,
  t,
  isDesktop = false,
  onBack,
  onSelectTransaction,
}: AccountDetailViewProps) {
  const { displayMode, setDisplayMode } =
    useDisplayCurrencyForAccount(accountId);
  const vm = useAccountDetail(accountId, displayMode);

  const catMap = useMemo(() => {
    const map = new Map<string, CategoryDTO>();
    for (const c of categories) {
      map.set(`${c.type}:${c.name.toLowerCase()}`, c);
    }
    return map;
  }, [categories]);

  const acc = vm.account;
  const nativeCurrency = acc?.currency || baseCurrency;
  const isForeign = nativeCurrency !== baseCurrency;
  const effectiveDisplay = isForeign ? displayMode : "native";

  const nativeBalance =
    vm.summary?.native_balance ??
    acc?.balance_native ??
    acc?.balance ??
    vm.balanceInfo?.balance_native ??
    0;
  const baseBalance =
    vm.summary?.base_balance ??
    acc?.balance_base ??
    acc?.balance ??
    vm.balanceInfo?.balance_base ??
    0;

  const primaryBalance =
    effectiveDisplay === "base" ? baseBalance : nativeBalance;
  const primaryCurrency =
    effectiveDisplay === "base" ? baseCurrency : nativeCurrency;
  const secondaryBalance =
    effectiveDisplay === "base" ? nativeBalance : baseBalance;
  const secondaryCurrency =
    effectiveDisplay === "base" ? nativeCurrency : baseCurrency;

  const totalIncome =
    effectiveDisplay === "base"
      ? (vm.summary?.base_total_income ?? 0)
      : (vm.summary?.native_total_income ?? 0);
  const totalExpense =
    effectiveDisplay === "base"
      ? (vm.summary?.base_total_expense ?? 0)
      : (vm.summary?.native_total_expense ?? 0);

  const hex = acc?.color || "#1B7A82";
  const tint = categoryTintPair(hex, theme.mode);

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        isDesktop && styles.contentDesktop,
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <AppButton
            label=""
            icon="arrow-left"
            variant="outline"
            size="sm"
            theme={theme}
            onPress={onBack}
          />
          <View style={[styles.iconWell, { backgroundColor: tint.bg }]}>
            <Feather name="credit-card" size={18} color={tint.fg} />
          </View>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>
              {acc?.name ?? t.accounts}
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {nativeCurrency}
            </Text>
          </View>
        </View>

        {isForeign && (
          <View style={styles.toggleRow}>
            <AppChip
              label={t.balanceInTemplate.replace("{currency}", nativeCurrency)}
              active={effectiveDisplay === "native"}
              theme={theme}
              onPress={() => void setDisplayMode("native")}
            />
            <AppChip
              label={t.showInBaseTemplate.replace("{base}", baseCurrency)}
              active={effectiveDisplay === "base"}
              theme={theme}
              onPress={() => void setDisplayMode("base")}
            />
          </View>
        )}
      </View>

      {vm.error && (
        <View
          style={[styles.errorBanner, { backgroundColor: theme.expenseSoft }]}
        >
          <Feather name="alert-circle" size={16} color={theme.expense} />
          <Text style={[styles.errorText, { color: theme.expense }]}>
            {vm.error}
          </Text>
        </View>
      )}

      <AppCard padded theme={theme} style={styles.heroCard}>
        <Text style={[styles.heroLabel, { color: theme.textSecondary }]}>
          {t.balanceInTemplate.replace("{currency}", primaryCurrency)}
        </Text>
        <Text
          style={[
            styles.heroAmount,
            {
              color: primaryBalance < 0 ? theme.expense : theme.text,
              fontVariant: ["tabular-nums"],
            },
          ]}
        >
          {formatCurrency(primaryBalance, primaryCurrency, lang)}
        </Text>
        {isForeign && (
          <Text
            style={[
              styles.secondaryAmount,
              { color: theme.textMuted, fontVariant: ["tabular-nums"] },
            ]}
          >
            ≈ {formatCurrency(secondaryBalance, secondaryCurrency, lang)}
          </Text>
        )}

        <View style={styles.metricsRow}>
          <View style={styles.metricCol}>
            <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
              {t.income}
            </Text>
            <Text
              style={[
                styles.metricValue,
                { color: theme.income, fontVariant: ["tabular-nums"] },
              ]}
            >
              +{formatCurrency(totalIncome, primaryCurrency, lang)}
            </Text>
          </View>
          <View style={styles.metricCol}>
            <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
              {t.expense}
            </Text>
            <Text
              style={[
                styles.metricValue,
                { color: theme.expense, fontVariant: ["tabular-nums"] },
              ]}
            >
              -{formatCurrency(totalExpense, primaryCurrency, lang)}
            </Text>
          </View>
        </View>
      </AppCard>

      <View style={styles.ledgerSection}>
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          {t.navLedger} ({vm.transactions.length})
        </Text>

        {vm.loading && vm.transactions.length === 0 ? (
          <SkeletonRows count={4} theme={theme} />
        ) : vm.transactions.length === 0 ? (
          <AppCard padded theme={theme} style={styles.emptyCard}>
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              {t.emptyTransactionsTitle}
            </Text>
          </AppCard>
        ) : (
          <AppCard padded={false} theme={theme}>
            {vm.transactions.map((tx, idx) => {
              const cat = catMap.get(
                `${tx.type}:${tx.category.toLowerCase()}`,
              );
              return (
                <TransactionRow
                  key={tx.id}
                  item={tx}
                  iconKey={cat?.icon}
                  categoryColor={cat?.color}
                  baseCurrency={baseCurrency}
                  lang={lang}
                  theme={theme}
                  showDivider={idx < vm.transactions.length - 1}
                  onPress={(item) => onSelectTransaction?.(item)}
                />
              );
            })}
          </AppCard>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, paddingBottom: 40, gap: 14 },
  contentDesktop: {
    maxWidth: 860,
    width: "100%",
    alignSelf: "center",
    padding: 24,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconWell: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 20, fontWeight: "800", letterSpacing: -0.3 },
  subtitle: { fontSize: 12, fontWeight: "700" },
  toggleRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  errorText: { fontSize: 13, fontWeight: "600", flex: 1 },
  heroCard: { gap: 6 },
  heroLabel: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  heroAmount: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  secondaryAmount: { fontSize: 14, fontWeight: "600" },
  metricsRow: { flexDirection: "row", gap: 20, marginTop: 10 },
  metricCol: { gap: 2 },
  metricLabel: { fontSize: 12, fontWeight: "600" },
  metricValue: { fontSize: 16, fontWeight: "800" },
  ledgerSection: { gap: 8 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  emptyCard: { alignItems: "center", paddingVertical: 20 },
  emptyText: { fontSize: 13, fontWeight: "600" },
});
