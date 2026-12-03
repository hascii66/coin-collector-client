import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { BarChart, type BarItem } from '../components/BarChart';
import { BudgetProgressRow } from '../components/BudgetProgressRow';
import { CategoryIcon } from '../components/CategoryIcon';
import { DatePickerField } from '../components/DatePickerField';
import { SkeletonRows } from '../components/SkeletonRows';
import { SummaryCard } from '../components/SummaryCard';
import { useDatePicker } from '../hooks/useDatePicker';
import { formatCurrency } from '../utils/format';
import { formatMonthDisplay, formatShortDate, type Translations } from '../utils/i18n';
import type { ReportsViewModel } from '../hooks/useReportsViewModel';
import type { BudgetStatusDTO } from '../types/budget';
import type { CategoryDTO } from '../types/category';
import type { AppLanguage } from '../types/settings';
import type { ThemePalette } from '../utils/theme';

interface ReportsViewProps {
  vm: ReportsViewModel;
  budgets?: BudgetStatusDTO[];
  categories?: CategoryDTO[];
  currency: string;
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
  isDesktop: boolean;
}

export function ReportsView({
  vm,
  budgets = [],
  categories = [],
  currency,
  lang,
  theme,
  t,
  isDesktop,
}: ReportsViewProps) {
  const dailyPicker = useDatePicker(vm.date, vm.setDate);

  const categoryIconMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) {
      map.set(`${c.type}:${c.name.toLowerCase()}`, c.icon);
    }
    return map;
  }, [categories]);

  const activeIncome =
    vm.mode === 'daily'
      ? vm.daily?.income ?? 0
      : vm.mode === 'monthly'
      ? vm.monthly?.income ?? 0
      : vm.yearly?.income ?? 0;
  const activeExpense =
    vm.mode === 'daily'
      ? vm.daily?.expense ?? 0
      : vm.mode === 'monthly'
      ? vm.monthly?.expense ?? 0
      : vm.yearly?.expense ?? 0;
  const totalFlow = activeIncome + activeExpense;
  const savedPct =
    activeIncome > 0
      ? Math.max(0, Math.min(100, Math.round(((activeIncome - activeExpense) / activeIncome) * 100)))
      : 0;
  const spentPct = totalFlow > 0 ? Math.round((activeExpense / totalFlow) * 100) : 0;

  const dailyBars: BarItem[] = (vm.daily?.by_category ?? []).map((c) => {
    const denom = c.type === 'income' ? vm.daily?.income || 1 : vm.daily?.expense || 1;
    return {
      label: `${c.category} (${c.type === 'income' ? t.income : t.expense})`,
      value: c.total,
      sharePct: Math.round((c.total / denom) * 100),
      color: c.type === 'income' ? theme.income : theme.expense,
    };
  });

  const monthlyBars: BarItem[] = (vm.monthly?.by_category ?? []).map((c) => {
    const denom = c.type === 'income' ? vm.monthly?.income || 1 : vm.monthly?.expense || 1;
    return {
      label: `${c.category} (${c.type === 'income' ? t.income : t.expense})`,
      value: c.total,
      sharePct: Math.round((c.total / denom) * 100),
      color: c.type === 'income' ? theme.income : theme.expense,
    };
  });

  const yearlyBars: BarItem[] = (vm.yearly?.months ?? []).map((m) => ({
    label: formatMonthDisplay(m.month, lang),
    income: m.income,
    expense: m.expense,
  }));

  const dailyIncomeCount = (vm.daily?.items ?? []).filter((it) => it.type === 'income').length;
  const dailyExpenseCount = (vm.daily?.items ?? []).filter((it) => it.type === 'expense').length;

  const periodLabel =
    vm.mode === 'daily'
      ? formatShortDate(vm.date, lang)
      : vm.mode === 'monthly'
      ? formatMonthDisplay(vm.month, lang)
      : String(vm.year);

  const ratioBar = totalFlow > 0 && (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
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
      contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topRow}>
        <View style={[styles.segmented, { backgroundColor: theme.surface }]}>
          {(['daily', 'monthly', 'yearly'] as const).map((m) => {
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
                <Text style={[styles.segText, { color: active ? theme.actionInk : theme.textMuted }]}>
                  {m === 'daily' ? t.daily : m === 'monthly' ? t.monthly : t.yearly}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.periodCluster}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.prev}
            style={[styles.iconNavBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={vm.prevPeriod}
          >
            <Feather name="chevron-left" size={18} color={theme.text} />
          </Pressable>
          <Text style={[styles.periodTitle, { color: theme.text }]}>{periodLabel}</Text>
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

      {vm.mode === 'daily' && (
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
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
        <View style={[styles.errorBanner, { backgroundColor: theme.expenseSoft }]}>
          <Feather name="alert-circle" size={16} color={theme.expense} />
          <Text style={[styles.errorText, { color: theme.expense }]}>{vm.error}</Text>
        </View>
      )}

      {vm.loading ? (
        <SkeletonRows count={5} theme={theme} />
      ) : vm.mode === 'daily' && vm.daily ? (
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

          {ratioBar}

          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{t.byCategory}</Text>
            <BarChart
              items={dailyBars}
              currency={currency}
              lang={lang}
              theme={theme}
              emptyText={t.emptyReport}
            />
          </View>

          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t.dailyTransactionsTitle}
            </Text>
            {vm.daily.items.length === 0 ? (
              <Text style={[styles.emptyItems, { color: theme.textMuted }]}>{t.emptyReport}</Text>
            ) : (
              <View style={styles.itemsList}>
                {vm.daily.items.map((item, idx) => {
                  const isInc = item.type === 'income';
                  const iconKey = categoryIconMap.get(
                    `${item.type}:${item.category.toLowerCase()}`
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
                          { backgroundColor: isInc ? theme.incomeSoft : theme.surface },
                        ]}
                      >
                        <CategoryIcon
                          icon={iconKey}
                          categoryName={item.category}
                          type={item.type}
                          size={17}
                          color={isInc ? theme.income : theme.textSecondary}
                        />
                      </View>
                      <View style={styles.itemInfo}>
                        <Text style={[styles.itemCategory, { color: theme.text }]}>
                          {item.category}
                        </Text>
                        {item.note ? (
                          <Text
                            numberOfLines={1}
                            style={[styles.itemNote, { color: theme.textSecondary }]}
                          >
                            {item.note}
                          </Text>
                        ) : null}
                      </View>
                      <Text
                        style={[
                          styles.itemAmount,
                          {
                            color: isInc ? theme.income : theme.expense,
                            fontVariant: ['tabular-nums'],
                          },
                        ]}
                      >
                        {isInc ? '+' : '-'}
                        {formatCurrency(item.amount, currency, lang)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </>
      ) : vm.mode === 'monthly' && vm.monthly ? (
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

          {ratioBar}

          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{t.byCategory}</Text>
            <BarChart
              items={monthlyBars}
              currency={currency}
              lang={lang}
              theme={theme}
              emptyText={t.emptyReport}
            />
          </View>

          {budgets.length > 0 && (
            <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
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
      ) : vm.mode === 'yearly' && vm.yearly ? (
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
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{t.monthlyComparison}</Text>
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
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  segmented: { flexDirection: 'row', borderRadius: 12, padding: 4, gap: 4, minWidth: 264 },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 9,
    alignItems: 'center',
    minHeight: 40,
    justifyContent: 'center',
  },
  segText: { fontSize: 14, fontWeight: '700' },
  periodCluster: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconNavBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodTitle: { fontSize: 18, fontWeight: '800', minWidth: 130, textAlign: 'center' },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 12 },
  errorText: { fontSize: 13, fontWeight: '600', flex: 1 },
  card: { borderRadius: 16, borderWidth: 1, padding: 18, gap: 12 },
  ratioHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  ratioLabel: { fontSize: 13, fontWeight: '700' },
  ratioTrack: { height: 10, borderRadius: 99, overflow: 'hidden', flexDirection: 'row' },
  ratioFill: { height: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  emptyItems: { textAlign: 'center', paddingVertical: 16, fontSize: 14 },
  itemsList: { gap: 2 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    gap: 12,
  },
  itemIconWell: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: { flex: 1, gap: 2 },
  itemCategory: { fontSize: 14, fontWeight: '700' },
  itemNote: { fontSize: 12 },
  itemAmount: { fontSize: 14, fontWeight: '800' },
});
