import React, { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { AccountFilterChips } from "../components/AccountFilterChips";
import { AppButton } from "../components/common";
import { SourceAppFilterChips } from "../components/SourceAppFilterChips";
import type { SourceAppFilterValue } from "../hooks/useSourceAppFilter";
import { DatePickerField } from "../components/DatePickerField";
import { ShimmerBlock } from "../components/Shimmer";
import { SkeletonRows } from "../components/SkeletonRows";
import { TransactionDetailPanel } from "../components/TransactionDetailPanel";
import { TransactionRow } from "../components/TransactionRow";
import { useDatePicker } from "../hooks/useDatePicker";
import { formatShortDate, type Translations } from "../utils/i18n";
import type { SearchTypeFilter, SearchViewModel } from "../hooks/useSearch";
import type { AccountDTO } from "../types/account";
import type { CategoryDTO } from "../types/category";
import type { AppLanguage } from "../types/settings";
import type { TransactionDTO } from "../types/transaction";
import type { ThemePalette } from "../utils/theme";

interface SearchViewProps {
  vm: SearchViewModel;
  categories: CategoryDTO[];
  accounts?: AccountDTO[];
  selectedAccountId?: string;
  onSelectAccount?: (accountId: string | "all") => void;
  selectedSourceApp?: SourceAppFilterValue;
  onSelectSourceApp?: (app: SourceAppFilterValue) => void;
  currency: string;
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
  isDesktop: boolean;
  onEdit: (tx: TransactionDTO) => void;
  onChanged?: () => void;
  onOpenTrips?: () => void;
  onBack?: () => void;
}

export function SearchView({
  vm,
  categories,
  accounts = [],
  selectedAccountId = "all",
  onSelectAccount,
  selectedSourceApp = "all",
  onSelectSourceApp,
  currency,
  lang,
  theme,
  t,
  isDesktop,
  onEdit,
  onChanged,
  onOpenTrips,
  onBack,
}: SearchViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filtersExpanded, setFiltersExpanded] = useState(isDesktop);

  const fromPicker = useDatePicker(vm.from, vm.setFrom);
  const toPicker = useDatePicker(vm.to, vm.setTo);

  const selectedTx = useMemo(
    () =>
      selectedId ? (vm.items.find((tx) => tx.id === selectedId) ?? null) : null,
    [vm.items, selectedId],
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, CategoryDTO>();
    for (const c of categories) {
      map.set(`${c.type}:${c.name.toLowerCase()}`, c);
    }
    return map;
  }, [categories]);

  const filteredCats = useMemo(
    () => (vm.type ? categories.filter((c) => c.type === vm.type) : categories),
    [categories, vm.type],
  );

  const hasFilters = Boolean(
    vm.query ||
    vm.from ||
    vm.to ||
    vm.type ||
    vm.categoryId ||
    vm.minAmount ||
    vm.maxAmount,
  );

  const selectedCat = selectedTx
    ? categoryMap.get(`${selectedTx.type}:${selectedTx.category.toLowerCase()}`)
    : undefined;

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
        <View
          style={[
            styles.headerText,
            { flexDirection: "row", alignItems: "center", gap: 10 },
          ]}
        >
          {!isDesktop && onBack ? (
            <AppButton
              label=""
              icon="arrow-left"
              variant="outline"
              size="sm"
              accessibilityLabel={t.prev}
              theme={theme}
              onPress={onBack}
            />
          ) : null}
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: theme.text }]}>
              {t.searchTitle}
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {t.searchSubtitle}
            </Text>
          </View>
        </View>
        {hasFilters && (
          <Pressable
            style={[
              styles.clearBtn,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
            onPress={vm.clearFilters}
          >
            <Feather name="x" size={14} color={theme.textSecondary} />
            <Text style={[styles.clearText, { color: theme.textSecondary }]}>
              {t.clearFilters}
            </Text>
          </Pressable>
        )}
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

      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.ground, borderColor: theme.border },
          ]}
        >
          <Feather name="search" size={16} color={theme.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder={t.searchInputPlaceholder}
            placeholderTextColor={theme.textMuted}
            value={vm.query}
            onChangeText={vm.setQuery}
          />
          {vm.query.length > 0 && (
            <Pressable onPress={() => vm.setQuery("")} hitSlop={8}>
              <Feather name="x" size={16} color={theme.textMuted} />
            </Pressable>
          )}
        </View>

        <View style={styles.chipBarRow}>
          <View style={styles.filterPills}>
            {(
              [
                { key: "", label: t.all },
                { key: "expense", label: t.expense },
                { key: "income", label: t.income },
              ] as { key: SearchTypeFilter; label: string }[]
            ).map((f) => {
              const active = vm.type === f.key;
              return (
                <Pressable
                  key={f.key || "all"}
                  onPress={() => vm.setType(f.key)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active
                        ? theme.actionSoft
                        : theme.surface,
                      borderColor: active ? theme.actionInk : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? theme.actionInk : theme.textSecondary },
                    ]}
                  >
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={() => setFiltersExpanded((v) => !v)}
            style={[
              styles.chip,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Feather name="sliders" size={13} color={theme.actionInk} />
            <Text style={[styles.chipText, { color: theme.actionInk }]}>
              {filtersExpanded ? "−" : "+"}
            </Text>
          </Pressable>
        </View>

        {filtersExpanded && (
          <View style={styles.advancedWrap}>
            {filteredCats.length > 0 && (
              <View style={styles.catChips}>
                <Pressable
                  onPress={() => vm.setCategoryId("")}
                  style={[
                    styles.chip,
                    {
                      backgroundColor:
                        vm.categoryId === "" ? theme.actionSoft : theme.surface,
                      borderColor:
                        vm.categoryId === "" ? theme.actionInk : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      {
                        color:
                          vm.categoryId === "" ? theme.actionInk : theme.text,
                      },
                    ]}
                  >
                    {t.all}
                  </Text>
                </Pressable>
                {filteredCats.map((c) => {
                  const active = vm.categoryId === c.id;
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => vm.setCategoryId(active ? "" : c.id)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active
                            ? theme.actionSoft
                            : theme.surface,
                          borderColor: active ? theme.actionInk : theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? theme.actionInk : theme.text },
                        ]}
                      >
                        {c.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            <View style={[styles.rangeRow, !isDesktop && styles.rangeCol]}>
              <View style={styles.rangeHalf}>
                <DatePickerField
                  label={t.searchFromLabel}
                  todayLabel={t.today}
                  yesterdayLabel={t.yesterday}
                  doneLabel={t.done}
                  picker={fromPicker}
                  theme={theme}
                  allowFuture={false}
                  showQuickChips={false}
                />
              </View>
              <View style={styles.rangeHalf}>
                <DatePickerField
                  label={t.searchToLabel}
                  todayLabel={t.today}
                  yesterdayLabel={t.yesterday}
                  doneLabel={t.done}
                  picker={toPicker}
                  theme={theme}
                  allowFuture={false}
                  showQuickChips={false}
                />
              </View>
            </View>

            <View style={styles.amountRangeRow}>
              <View style={styles.rangeHalf}>
                <Text
                  style={[styles.smallLabel, { color: theme.textSecondary }]}
                >
                  {t.searchMinAmount} ({currency})
                </Text>
                <TextInput
                  style={[
                    styles.numInput,
                    {
                      backgroundColor: theme.ground,
                      borderColor: theme.border,
                      color: theme.text,
                      fontVariant: ["tabular-nums"],
                    },
                  ]}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  placeholderTextColor={theme.textMuted}
                  value={vm.minAmount}
                  onChangeText={vm.setMinAmount}
                />
              </View>
              <View style={styles.rangeHalf}>
                <Text
                  style={[styles.smallLabel, { color: theme.textSecondary }]}
                >
                  {t.searchMaxAmount} ({currency})
                </Text>
                <TextInput
                  style={[
                    styles.numInput,
                    {
                      backgroundColor: theme.ground,
                      borderColor: theme.border,
                      color: theme.text,
                      fontVariant: ["tabular-nums"],
                    },
                  ]}
                  keyboardType="decimal-pad"
                  placeholder="∞"
                  placeholderTextColor={theme.textMuted}
                  value={vm.maxAmount}
                  onChangeText={vm.setMaxAmount}
                />
              </View>
            </View>
          </View>
        )}
      </View>

      {vm.loading ? (
        <ShimmerBlock theme={theme} width={96} height={13} borderRadius={6} />
      ) : (
        <Text style={[styles.countLabel, { color: theme.textMuted }]}>
          {vm.totalCount} {t.searchResultsCount}
        </Text>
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

      <View
        style={[styles.splitLayout, isDesktop && styles.splitLayoutDesktop]}
      >
        <View style={styles.listCol}>
          {vm.loading ? (
            <SkeletonRows count={5} theme={theme} />
          ) : vm.items.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <View
                style={[
                  styles.emptyIconWell,
                  { backgroundColor: theme.surface },
                ]}
              >
                <Feather name="search" size={22} color={theme.textSecondary} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                {t.searchEmptyTitle}
              </Text>
              <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
                {t.searchEmptyBody}
              </Text>
            </View>
          ) : (
            <View style={styles.resultsWrap}>
              <View
                style={[
                  styles.listCard,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                {vm.items.map((item, idx) => {
                  const cat = categoryMap.get(
                    `${item.type}:${item.category.toLowerCase()}`,
                  );
                  return (
                    <TransactionRow
                      key={item.id}
                      item={item}
                      iconKey={cat?.icon}
                      categoryColor={cat?.color}
                      baseCurrency={currency}
                      lang={lang}
                      theme={theme}
                      selected={isDesktop && selectedId === item.id}
                      showDivider={idx < vm.items.length - 1}
                      subtitlePrefix={formatShortDate(item.date, lang)}
                      onPress={(tx) => setSelectedId(tx.id)}
                    />
                  );
                })}
              </View>

              {vm.loadingMore ? (
                <SkeletonRows count={2} theme={theme} />
              ) : vm.hasMore ? (
                <Pressable
                  style={[
                    styles.loadMoreBtn,
                    { backgroundColor: theme.card, borderColor: theme.border },
                  ]}
                  onPress={() => void vm.loadMore()}
                >
                  <Text
                    style={[styles.loadMoreText, { color: theme.actionInk }]}
                  >
                    {t.loadMore}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          )}
        </View>

        <TransactionDetailPanel
          transaction={selectedTx}
          categoryIcon={selectedCat?.icon}
          categoryColor={selectedCat?.color}
          currency={currency}
          lang={lang}
          theme={theme}
          t={t}
          isDesktop={isDesktop}
          onOpenTrip={onOpenTrips}
          onClose={() => setSelectedId(null)}
          onEdit={onEdit}
          onDelete={async (id) => {
            await vm.deleteTransaction(id);
            if (onChanged) onChanged();
          }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, gap: 14 },
  contentDesktop: { paddingHorizontal: 32, paddingVertical: 24 },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  headerText: { flex: 1, gap: 2 },
  title: { fontSize: 23, fontWeight: "800", letterSpacing: -0.4 },
  subtitle: { fontSize: 13 },
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  clearText: { fontSize: 12, fontWeight: "700" },
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  searchInput: { flex: 1, fontSize: 15, paddingVertical: 8 },
  chipBarRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  filterPills: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 6,
    minHeight: 34,
  },
  chipText: { fontSize: 13, fontWeight: "700" },
  advancedWrap: { gap: 12, paddingTop: 4 },
  catChips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  rangeRow: { flexDirection: "row", gap: 10 },
  rangeCol: { flexDirection: "column" },
  rangeHalf: { flex: 1, gap: 6 },
  amountRangeRow: { flexDirection: "row", gap: 10 },
  smallLabel: { fontSize: 12, fontWeight: "600" },
  numInput: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    minHeight: 44,
  },
  countLabel: { fontSize: 12, fontWeight: "700", paddingHorizontal: 4 },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  errorText: { fontSize: 13, fontWeight: "600", flex: 1 },
  splitLayout: { gap: 16 },
  splitLayoutDesktop: { flexDirection: "row", alignItems: "flex-start" },
  listCol: { flex: 1 },
  resultsWrap: { gap: 12 },
  listCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  loadMoreBtn: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  loadMoreText: { fontSize: 14, fontWeight: "700" },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 32,
    alignItems: "center",
    gap: 8,
  },
  emptyIconWell: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", textAlign: "center" },
  emptyBody: {
    fontSize: 14,
    textAlign: "center",
    maxWidth: 320,
    lineHeight: 20,
  },
});
