import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { CategoryIcon } from '../components/CategoryIcon';
import { SkeletonRows } from '../components/SkeletonRows';
import { SummaryCard } from '../components/SummaryCard';
import { TransactionDetailPanel } from '../components/TransactionDetailPanel';
import { formatCurrency } from '../utils/format';
import { formatMonthDisplay, formatShortDate, type Translations } from '../utils/i18n';
import type {
  TransactionFilterType,
  TransactionsViewModel,
} from '../hooks/useTransactionsViewModel';
import type { CategoryDTO } from '../types/category';
import type { AppLanguage } from '../types/settings';
import type { TransactionDTO } from '../types/transaction';
import type { ThemePalette } from '../utils/theme';

interface TransactionsViewProps {
  vm: TransactionsViewModel;
  categories: CategoryDTO[];
  currency: string;
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
  isDesktop: boolean;
  onAddNew: () => void;
  onEdit: (tx: TransactionDTO) => void;
}

export function TransactionsView({
  vm,
  categories,
  currency,
  lang,
  theme,
  t,
  isDesktop,
  onAddNew,
  onEdit,
}: TransactionsViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selectedTx = useMemo(
    () => (selectedId ? vm.items.find((tx) => tx.id === selectedId) ?? null : null),
    [vm.items, selectedId]
  );

  const categoryIconMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) {
      map.set(`${c.type}:${c.name.toLowerCase()}`, c.icon);
    }
    return map;
  }, [categories]);

  const groupedByDate = useMemo(() => {
    const groups: { date: string; rows: TransactionDTO[] }[] = [];
    for (const tx of vm.filteredItems) {
      const last = groups[groups.length - 1];
      if (last && last.date === tx.date) {
        last.rows.push(tx);
      } else {
        groups.push({ date: tx.date, rows: [tx] });
      }
    }
    return groups;
  }, [vm.filteredItems]);

  const cycleSubtitle =
    vm.startDate && vm.endDate
      ? `${vm.startDate} ${t.billingRangeTo} ${vm.endDate}`
      : undefined;

  const hasActiveFilters = vm.typeFilter !== 'all' || vm.searchQuery.trim().length > 0;

  const selectedIconKey = selectedTx
    ? categoryIconMap.get(`${selectedTx.type}:${selectedTx.category.toLowerCase()}`)
    : undefined;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View style={styles.periodCluster}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.prev}
            style={[styles.iconNavBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={vm.prevMonth}
          >
            <Feather name="chevron-left" size={18} color={theme.text} />
          </Pressable>
          <View style={styles.periodText}>
            <Text style={[styles.monthTitle, { color: theme.text }]}>
              {formatMonthDisplay(vm.month, lang)}
            </Text>
            {cycleSubtitle ? (
              <Text style={[styles.cycleSub, { color: theme.textMuted }]}>{cycleSubtitle}</Text>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.next}
            style={[styles.iconNavBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={vm.nextMonth}
          >
            <Feather name="chevron-right" size={18} color={theme.text} />
          </Pressable>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            style={[styles.exportBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => void vm.exportCSV()}
          >
            <Feather name="download" size={14} color={theme.actionInk} />
            <Text style={[styles.exportText, { color: theme.text }]}>{t.exportCSV}</Text>
          </Pressable>
          <Pressable
            style={[styles.exportBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => void vm.exportJSON()}
          >
            <Feather name="code" size={14} color={theme.actionInk} />
            <Text style={[styles.exportText, { color: theme.text }]}>{t.exportJSON}</Text>
          </Pressable>
        </View>
      </View>

      <SummaryCard
        income={vm.totals.income}
        expense={vm.totals.expense}
        balance={vm.totals.balance}
        currency={currency}
        lang={lang}
        theme={theme}
        t={t}
        subtitle={cycleSubtitle}
        incomeCount={vm.incomeCount}
        expenseCount={vm.expenseCount}
        isDesktop={isDesktop}
      />

      <View style={[styles.filterBar, isDesktop && styles.filterBarDesktop]}>
        <View style={styles.filterPills}>
          {(
            [
              { key: 'all', label: t.all },
              { key: 'expense', label: t.expense },
              { key: 'income', label: t.income },
            ] as { key: TransactionFilterType; label: string }[]
          ).map((f) => {
            const active = vm.typeFilter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => vm.setTypeFilter(f.key)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? theme.actionSoft : theme.card,
                    borderColor: active ? theme.actionInk : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    { color: active ? theme.actionInk : theme.textSecondary },
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.card, borderColor: theme.border },
            isDesktop && { maxWidth: 280 },
          ]}
        >
          <Feather name="search" size={15} color={theme.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder={t.searchPlaceholder}
            placeholderTextColor={theme.textMuted}
            value={vm.searchQuery}
            onChangeText={vm.setSearchQuery}
          />
          {vm.searchQuery.length > 0 && (
            <Pressable onPress={() => vm.setSearchQuery('')} hitSlop={8}>
              <Feather name="x" size={15} color={theme.textMuted} />
            </Pressable>
          )}
        </View>
      </View>

      {vm.error && (
        <View style={[styles.errorBanner, { backgroundColor: theme.expenseSoft }]}>
          <Feather name="alert-circle" size={16} color={theme.expense} />
          <Text style={[styles.errorText, { color: theme.expense }]}>{vm.error}</Text>
        </View>
      )}

      <View style={[styles.splitLayout, isDesktop && styles.splitLayoutDesktop]}>
        <View style={styles.listCol}>
          {vm.loading ? (
            <SkeletonRows count={5} theme={theme} />
          ) : groupedByDate.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <View style={[styles.emptyIconWell, { backgroundColor: theme.surface }]}>
                <Feather
                  name={hasActiveFilters ? 'filter' : 'inbox'}
                  size={24}
                  color={theme.textSecondary}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                {hasActiveFilters ? t.emptyFilteredTitle : t.emptyTransactionsTitle}
              </Text>
              <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
                {hasActiveFilters ? t.emptyFilteredBody : t.emptyTransactionsBody}
              </Text>
              <Pressable
                style={[styles.emptyCta, { backgroundColor: theme.action }]}
                onPress={hasActiveFilters ? vm.clearFilters : onAddNew}
              >
                <Text style={[styles.emptyCtaText, { color: theme.actionText }]}>
                  {hasActiveFilters ? t.clearFilters : t.addTransaction}
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.groupsWrap}>
              {groupedByDate.map((group) => (
                <View key={group.date} style={styles.groupBlock}>
                  <Text style={[styles.dateGroupLabel, { color: theme.textMuted }]}>
                    {formatShortDate(group.date, lang)} · {group.date}
                  </Text>
                  <View
                    style={[
                      styles.groupCard,
                      { backgroundColor: theme.card, borderColor: theme.border },
                    ]}
                  >
                    {group.rows.map((item, idx) => {
                      const iconKey = categoryIconMap.get(
                        `${item.type}:${item.category.toLowerCase()}`
                      );
                      const isInc = item.type === 'income';
                      const isSelected = isDesktop && selectedId === item.id;
                      return (
                        <Pressable
                          key={item.id}
                          onPress={() => setSelectedId(item.id)}
                          style={({ pressed }) => [
                            styles.txRow,
                            idx < group.rows.length - 1 && {
                              borderBottomWidth: 1,
                              borderBottomColor: theme.border,
                            },
                            isSelected && { backgroundColor: theme.actionSoft },
                            pressed && !isSelected && { backgroundColor: theme.surface },
                          ]}
                        >
                          <View
                            style={[
                              styles.txIconWell,
                              { backgroundColor: isInc ? theme.incomeSoft : theme.surface },
                            ]}
                          >
                            <CategoryIcon
                              icon={iconKey}
                              categoryName={item.category}
                              type={item.type}
                              size={18}
                              color={isInc ? theme.income : theme.textSecondary}
                            />
                          </View>

                          <View style={styles.txInfo}>
                            <Text style={[styles.txCategory, { color: theme.text }]}>
                              {item.category}
                            </Text>
                            {item.note ? (
                              <Text
                                numberOfLines={1}
                                style={[styles.txNote, { color: theme.textSecondary }]}
                              >
                                {item.note}
                              </Text>
                            ) : null}
                          </View>

                          <View style={styles.txRight}>
                            <Text
                              style={[
                                styles.txAmount,
                                {
                                  color: isInc ? theme.income : theme.expense,
                                  fontVariant: ['tabular-nums'],
                                },
                              ]}
                            >
                              {isInc ? '+' : '-'}
                              {formatCurrency(item.amount, currency, lang)}
                            </Text>
                            <Feather name="chevron-right" size={14} color={theme.textMuted} />
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        <TransactionDetailPanel
          transaction={selectedTx}
          categoryIcon={selectedIconKey}
          currency={currency}
          lang={lang}
          theme={theme}
          t={t}
          isDesktop={isDesktop}
          onClose={() => setSelectedId(null)}
          onEdit={onEdit}
          onDelete={vm.deleteTransaction}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  contentDesktop: { paddingHorizontal: 32, paddingVertical: 24 },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  periodCluster: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconNavBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodText: { minWidth: 140 },
  monthTitle: { fontSize: 21, fontWeight: '800', letterSpacing: -0.4 },
  cycleSub: { fontSize: 12, marginTop: 1 },
  headerActions: { flexDirection: 'row', gap: 8 },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    minHeight: 40,
  },
  exportText: { fontSize: 12, fontWeight: '700' },
  filterBar: { gap: 10, marginBottom: 16 },
  filterBarDesktop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  filterPills: { flexDirection: 'row', gap: 8 },
  filterPill: {
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 38,
    justifyContent: 'center',
  },
  filterPillText: { fontSize: 13, fontWeight: '700' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 42,
    flex: 1,
  },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 8 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
  },
  errorText: { fontSize: 13, fontWeight: '600', flex: 1 },
  splitLayout: { gap: 16 },
  splitLayoutDesktop: { flexDirection: 'row', alignItems: 'flex-start' },
  listCol: { flex: 1 },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 32,
    alignItems: 'center',
    gap: 10,
  },
  emptyIconWell: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  emptyBody: { fontSize: 14, textAlign: 'center', maxWidth: 320, lineHeight: 20 },
  emptyCta: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    minHeight: 44,
    justifyContent: 'center',
  },
  emptyCtaText: { fontSize: 14, fontWeight: '700' },
  groupsWrap: { gap: 16 },
  groupBlock: { gap: 8 },
  dateGroupLabel: { fontSize: 12, fontWeight: '700', paddingHorizontal: 4 },
  groupCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
    minHeight: 64,
  },
  txIconWell: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txInfo: { flex: 1, gap: 2 },
  txCategory: { fontSize: 15, fontWeight: '700' },
  txNote: { fontSize: 13 },
  txRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  txAmount: { fontSize: 15, fontWeight: '800' },
});
