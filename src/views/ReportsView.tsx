import React, { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { AccountFilterChips } from "../components/AccountFilterChips";
import { SourceAppFilterChips } from "../components/SourceAppFilterChips";
import type { SourceAppFilterValue } from "../hooks/useSourceAppFilter";
import { formatSourceAppLabel } from "../types/slip";
import { BarChart, type BarItem } from "../components/BarChart";
import { BudgetProgressRow } from "../components/BudgetProgressRow";
import {
  CashflowColumnChart,
  type ColumnMonthItem,
} from "../components/CashflowColumnChart";
import { CategoryIcon } from "../components/CategoryIcon";
import { ComparisonCard } from "../components/ComparisonCard";
import { DatePickerField } from "../components/DatePickerField";
import { ReportsSkeleton } from "../components/SkeletonRows";
import {
  SpendingBreakdown,
  type BreakdownSlice,
} from "../components/SpendingBreakdown";
import { SummaryCard } from "../components/SummaryCard";
import { useComparison } from "../hooks/useComparison";
import { useDatePicker } from "../hooks/useDatePicker";
import {
  categoryTintPair,
  resolveCategoryColor,
} from "../utils/categoryColors";
import { formatCurrency, formatTransactionAmount } from "../utils/format";
import {
  formatMonthDisplay,
  formatShortDate,
  type Translations,
} from "../utils/i18n";
import type { ReportsViewModel } from "../hooks/useReportsViewModel";
import type { AccountDTO } from "../types/account";
import type { BudgetStatusDTO } from "../types/budget";
import type { CategoryDTO } from "../types/category";
import type { AppLanguage } from "../types/settings";
import type { ThemePalette } from "../utils/theme";

interface ReportsViewProps {
  vm: ReportsViewModel;
  budgets?: BudgetStatusDTO[];
  categories?: CategoryDTO[];
  accounts?: AccountDTO[];
  selectedAccountId?: string;
  onSelectAccount?: (accountId: string | "all") => void;
  selectedSourceApp?: SourceAppFilterValue;
  onSelectSourceApp?: (app: SourceAppFilterValue) => void;
  firstDayOfMonth?: number;
  currency: string;
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
  isDesktop: boolean;
}

function shortMonthLabel(monthKey: string, lang: AppLanguage): string {
  const [yStr, mStr] = monthKey.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return monthKey;
  try {
    return new Intl.DateTimeFormat(lang === "th" ? "th-TH" : "en-US", {
      month: "short",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(y, m - 1, 1)));
  } catch {
    return mStr;
  }
}

export function ReportsView({
  vm,
  budgets = [],
  categories = [],
  accounts = [],
  selectedAccountId = "all",
  onSelectAccount,
  selectedSourceApp = "all",
  onSelectSourceApp,
  firstDayOfMonth = 1,
  currency,
  lang,
  theme,
  t,
  isDesktop,
}: ReportsViewProps) {
  const dailyPicker = useDatePicker(vm.date, vm.setDate);
  const compMode = vm.mode === "yearly" ? "year" : "month";
  const compPeriod = vm.mode === "yearly" ? String(vm.year) : vm.month;
  const comparisonVM = useComparison(
    vm.mode === "monthly" || vm.mode === "yearly",
    compMode,
    compPeriod,
    firstDayOfMonth,
    "prev",
    selectedAccountId === "all" ? undefined : selectedAccountId,
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, CategoryDTO>();
    for (const c of categories) {
      map.set(`${c.type}:${c.name.toLowerCase()}`, c);
    }
    return map;
  }, [categories]);

  const activeIncome =
    vm.mode === "daily"
      ? (vm.daily?.income ?? 0)
      : vm.mode === "monthly"
        ? (vm.monthly?.income ?? 0)
        : (vm.yearly?.income ?? 0);
  const activeExpense =
    vm.mode === "daily"
      ? (vm.daily?.expense ?? 0)
      : vm.mode === "monthly"
        ? (vm.monthly?.expense ?? 0)
        : (vm.yearly?.expense ?? 0);
  const totalFlow = activeIncome + activeExpense;
  const savedPct =
    activeIncome > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(((activeIncome - activeExpense) / activeIncome) * 100),
          ),
        )
      : 0;
  const spentPct =
    totalFlow > 0 ? Math.round((activeExpense / totalFlow) * 100) : 0;

  const dailyBars: BarItem[] = (vm.daily?.by_category ?? []).map((c) => {
    const denom =
      c.type === "income" ? vm.daily?.income || 1 : vm.daily?.expense || 1;
    const cat = categoryMap.get(`${c.type}:${c.category.toLowerCase()}`);
    return {
      label: `${c.category} (${c.type === "income" ? t.income : t.expense})`,
      value: c.total,
      sharePct: Math.round((c.total / denom) * 100),
      color: resolveCategoryColor(cat?.color, cat?.icon, c.category, c.type),
    };
  });

  const monthlyBars: BarItem[] = (vm.monthly?.by_category ?? []).map((c) => {
    const denom =
      c.type === "income" ? vm.monthly?.income || 1 : vm.monthly?.expense || 1;
    const cat = categoryMap.get(`${c.type}:${c.category.toLowerCase()}`);
    return {
      label: `${c.category} (${c.type === "income" ? t.income : t.expense})`,
      value: c.total,
      sharePct: Math.round((c.total / denom) * 100),
      color: resolveCategoryColor(cat?.color, cat?.icon, c.category, c.type),
    };
  });

  const activeExpenseSlices: BreakdownSlice[] = (
    vm.mode === "daily"
      ? (vm.daily?.by_category ?? [])
      : (vm.monthly?.by_category ?? [])
  )
    .filter((c) => c.type === "expense" && c.total > 0)
    .map((c) => {
      const cat = categoryMap.get(`expense:${c.category.toLowerCase()}`);
      return {
        label: c.category,
        value: c.total,
        color: resolveCategoryColor(
          cat?.color,
          cat?.icon,
          c.category,
          "expense",
        ),
      };
    });

  const yearlyBars: BarItem[] = (vm.yearly?.months ?? []).map((m) => ({
    label: formatMonthDisplay(m.month, lang),
    income: m.income,
    expense: m.expense,
  }));

  const yearlyColumns: ColumnMonthItem[] = (vm.yearly?.months ?? []).map(
    (m) => ({
      shortLabel: shortMonthLabel(m.month, lang),
      income: m.income,
      expense: m.expense,
    }),
  );

  const dailyIncomeCount = (vm.daily?.items ?? []).filter(
    (it) => it.type === "income",
  ).length;
  const dailyExpenseCount = (vm.daily?.items ?? []).filter(
    (it) => it.type === "expense",
  ).length;

  const periodLabel =
    vm.mode === "daily"
      ? formatShortDate(vm.date, lang)
      : vm.mode === "monthly"
        ? formatMonthDisplay(vm.month, lang)
        : String(vm.year);

  const ratioBar = totalFlow > 0 && (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      <View style={styles.ratioHeader}>
        <Text style={[styles.ratioLabel, { color: theme.income }]}>
          {t.savingsRate}: {savedPct}%
        </Text>
        <Text style={[styles.ratioLabel, { color: theme.expense }]}>
          {t.spentRate}: {spentPct}%
        </Text>
      </View>
      <View style={[styles.ratioTrack, { backgroundColor: theme.surface }]}>
        <View
          style={[
            styles.ratioFill,
            { width: `${100 - spentPct}%`, backgroundColor: theme.income },
          ]}
        />
        <View
          style={[
            styles.ratioFill,
            { width: `${spentPct}%`, backgroundColor: theme.expense },
          ]}
        />
      </View>
    </View>
  );

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        isDesktop && styles.contentDesktop,
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topRow}>
        <View style={[styles.segmented, { backgroundColor: theme.surface }]}>
          {(["daily", "monthly", "yearly"] as const).map((m) => {
            const active = vm.mode === m;
            return (
              <Pressable
                key={m}
                style={[
                  styles.segBtn,
                  active && {
                    backgroundColor: theme.card,
                    borderColor: theme.border,
                    borderWidth: 1,
                  },
                ]}
                onPress={() => vm.setMode(m)}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.segText,
                    { color: active ? theme.actionInk : theme.textMuted },
                  ]}
                >
                  {m === "daily"
                    ? t.daily
                    : m === "monthly"
                      ? t.monthly
                      : t.yearly}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.periodCluster}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.prev}
            style={[
              styles.iconNavBtn,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
            onPress={vm.prevPeriod}
          >
            <Feather name="chevron-left" size={18} color={theme.text} />
          </Pressable>
          <Text style={[styles.periodTitle, { color: theme.text }]}>
            {periodLabel}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.next}
            disabled={!vm.canNextPeriod}
            style={[
              styles.iconNavBtn,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
                opacity: vm.canNextPeriod ? 1 : 0.4,
              },
            ]}
            onPress={vm.nextPeriod}
          >
            <Feather name="chevron-right" size={18} color={theme.text} />
          </Pressable>
        </View>
      </View>

      {accounts.length > 0 && onSelectAccount && (
        <AccountFilterChips
          accounts={accounts}
          selectedId={selectedAccountId}
          onSelect={onSelectAccount}
          baseCurrency={currency}
          theme={theme}
          t={t}
        />
      )}

      {onSelectSourceApp && (
        <SourceAppFilterChips
          selectedApp={selectedSourceApp}
          onSelect={onSelectSourceApp}
          theme={theme}
          t={t}
        />
      )}

      {vm.mode === "daily" && (
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <DatePickerField
            label={t.selectDate}
            todayLabel={t.today}
            yesterdayLabel={t.yesterday}
            doneLabel={t.done}
            picker={dailyPicker}
            theme={theme}
            allowFuture={false}
            showQuickChips
          />
        </View>
      )}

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

      {vm.loading ? (
        <ReportsSkeleton mode={vm.mode} theme={theme} isDesktop={isDesktop} />
      ) : vm.mode === "daily" && vm.daily ? (
        <>
          <SummaryCard
            income={vm.daily.income}
            expense={vm.daily.expense}
            balance={vm.daily.balance}
            currency={currency}
            lang={lang}
            theme={theme}
            t={t}
            subtitle={vm.daily.date}
            incomeCount={dailyIncomeCount}
            expenseCount={dailyExpenseCount}
            isDesktop={isDesktop}
          />

          {activeExpenseSlices.length > 0 && (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {t.spendingShareTitle}
              </Text>
              <SpendingBreakdown
                slices={activeExpenseSlices}
                currency={currency}
                lang={lang}
                theme={theme}
                totalLabel={t.spentRate}
              />
            </View>
          )}

          {ratioBar}

          <View
            style={[
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t.byCategory}
            </Text>
            <BarChart
              items={dailyBars}
              currency={currency}
              lang={lang}
              theme={theme}
              emptyText={t.emptyReport}
            />
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t.dailyTransactionsTitle}
            </Text>
            {vm.daily.items.length === 0 ? (
              <Text style={[styles.emptyItems, { color: theme.textMuted }]}>
                {t.emptyReport}
              </Text>
            ) : (
              <View style={styles.itemsList}>
                {vm.daily.items.map((item, idx) => {
                  const isInc = item.type === "income";
                  const cat = categoryMap.get(
                    `${item.type}:${item.category.toLowerCase()}`,
                  );
                  const tint = categoryTintPair(
                    resolveCategoryColor(
                      cat?.color,
                      cat?.icon,
                      item.category,
                      item.type,
                    ),
                    theme.mode,
                  );
                  const formatted = formatTransactionAmount(
                    item,
                    currency,
                    lang,
                  );
                  return (
                    <View
                      key={item.id || `${item.category}-${idx}`}
                      style={[
                        styles.itemRow,
                        idx < vm.daily!.items.length - 1 && {
                          borderBottomWidth: 1,
                          borderBottomColor: theme.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.itemIconWell,
                          { backgroundColor: tint.bg },
                        ]}
                      >
                        <CategoryIcon
                          icon={cat?.icon}
                          categoryName={item.category}
                          type={item.type}
                          size={17}
                          color={tint.fg}
                        />
                      </View>
                      <View style={styles.itemInfo}>
                        <Text
                          numberOfLines={1}
                          style={[styles.itemCategory, { color: theme.text }]}
                        >
                          {item.category}
                        </Text>
                        {item.note ? (
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.itemNote,
                              { color: theme.textSecondary },
                            ]}
                          >
                            {item.note}
                          </Text>
                        ) : null}
                      </View>
                      <View style={styles.itemAmtCol}>
                        <Text
                          style={[
                            styles.itemAmount,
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
                              styles.itemSubAmt,
                              {
                                color: theme.textMuted,
                                fontVariant: ["tabular-nums"],
                              },
                            ]}
                          >
                            {formatted.secondary}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </>
      ) : vm.mode === "monthly" && vm.monthly ? (
        <>
          <SummaryCard
            income={vm.monthly.income}
            expense={vm.monthly.expense}
            balance={vm.monthly.balance}
            currency={currency}
            lang={lang}
            theme={theme}
            t={t}
            subtitle={`${vm.monthly.start_date} ${t.billingRangeTo} ${vm.monthly.end_date}`}
            isDesktop={isDesktop}
          />

          <ComparisonCard
            vm={comparisonVM}
            mode="month"
            currency={currency}
            lang={lang}
            theme={theme}
            t={t}
          />

          {vm.monthly.by_source_app && vm.monthly.by_source_app.length > 0 && (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {t.bySourceAppTitle}
              </Text>
              <View style={styles.itemsList}>
                {vm.monthly.by_source_app.map((row) => (
                  <View
                    key={row.source_app}
                    style={[
                      styles.itemRow,
                      {
                        justifyContent: "space-between",
                        paddingVertical: 8,
                        borderBottomWidth: 1,
                        borderBottomColor: theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        { fontSize: 13, fontWeight: "700", color: theme.text },
                      ]}
                    >
                      {`${formatSourceAppLabel(row.source_app)} (${row.count})`}
                    </Text>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "800",
                        color: theme.text,
                        fontVariant: ["tabular-nums"],
                      }}
                    >
                      {formatCurrency(row.total, currency, lang)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {activeExpenseSlices.length > 0 && (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {t.spendingShareTitle}
              </Text>
              <SpendingBreakdown
                slices={activeExpenseSlices}
                currency={currency}
                lang={lang}
                theme={theme}
                totalLabel={t.spentRate}
              />
            </View>
          )}

          {ratioBar}

          <View
            style={[
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t.byCategory}
            </Text>
            <BarChart
              items={monthlyBars}
              currency={currency}
              lang={lang}
              theme={theme}
              emptyText={t.emptyReport}
            />
          </View>

          {budgets.length > 0 && (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {t.budgetsSummaryTitle}
              </Text>
              <View style={{ gap: 14 }}>
                {budgets.map((b) => (
                  <BudgetProgressRow
                    key={b.budget.id}
                    item={b}
                    currency={currency}
                    lang={lang}
                    theme={theme}
                    t={t}
                  />
                ))}
              </View>
            </View>
          )}
        </>
      ) : vm.mode === "yearly" && vm.yearly ? (
        <>
          <SummaryCard
            income={vm.yearly.income}
            expense={vm.yearly.expense}
            balance={vm.yearly.balance}
            currency={currency}
            lang={lang}
            theme={theme}
            t={t}
            subtitle={String(vm.yearly.year)}
            isDesktop={isDesktop}
          />

          <ComparisonCard
            vm={comparisonVM}
            mode="year"
            currency={currency}
            lang={lang}
            theme={theme}
            t={t}
          />
          <View
            style={[
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t.cashflowTrendTitle}
            </Text>
            <CashflowColumnChart
              items={yearlyColumns}
              incomeLabel={t.income}
              expenseLabel={t.expense}
              theme={theme}
            />
          </View>
          <View
            style={[
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t.monthlyComparison}
            </Text>
            <BarChart
              items={yearlyBars}
              currency={currency}
              lang={lang}
              theme={theme}
              emptyText={t.emptyReport}
            />
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, gap: 14 },
  contentDesktop: { paddingHorizontal: 32, paddingVertical: 24 },
  topRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  segmented: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 4,
    gap: 4,
    minWidth: 264,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 9,
    alignItems: "center",
    minHeight: 40,
    justifyContent: "center",
  },
  segText: { fontSize: 13, fontWeight: "700" },
  periodCluster: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconNavBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  periodTitle: {
    fontSize: 18,
    fontWeight: "800",
    minWidth: 130,
    textAlign: "center",
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  errorText: { fontSize: 13, fontWeight: "600", flex: 1 },
  card: { borderRadius: 16, borderWidth: 1, padding: 18, gap: 12 },
  ratioHeader: { flexDirection: "row", justifyContent: "space-between" },
  ratioLabel: { fontSize: 13, fontWeight: "700" },
  ratioTrack: {
    height: 10,
    borderRadius: 99,
    overflow: "hidden",
    flexDirection: "row",
  },
  ratioFill: { height: 10 },
  sectionTitle: { fontSize: 16, fontWeight: "700" },
  emptyItems: { textAlign: "center", paddingVertical: 16, fontSize: 14 },
  itemsList: { gap: 2 },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 11,
    gap: 12,
  },
  itemIconWell: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  itemInfo: { flex: 1, minWidth: 0, gap: 2 },
  itemCategory: { fontSize: 14, fontWeight: "700" },
  itemNote: { fontSize: 12 },
  itemAmtCol: { alignItems: "flex-end", gap: 1 },
  itemAmount: { fontSize: 14, fontWeight: "800" },
  itemSubAmt: { fontSize: 11, fontWeight: "600" },
});
