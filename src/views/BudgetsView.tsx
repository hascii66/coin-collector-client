import React, { useState } from "react";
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
import { AppButton, AppChip } from "../components/common";
import { BottomSheet } from "../components/BottomSheet";
import { BudgetProgressRow } from "../components/BudgetProgressRow";
import { BudgetsSkeleton } from "../components/SkeletonRows";
import { formatCurrency } from "../utils/format";
import { formatMonthDisplay, type Translations } from "../utils/i18n";
import type { BudgetsViewModel } from "../hooks/useBudgets";
import type { AccountDTO } from "../types/account";
import type { BudgetPeriod, BudgetStatusDTO } from "../types/budget";
import type { CategoryDTO } from "../types/category";
import type { AppLanguage } from "../types/settings";
import type { ThemePalette } from "../utils/theme";

interface BudgetsViewProps {
  vm: BudgetsViewModel;
  categories: CategoryDTO[];
  accounts?: AccountDTO[];
  selectedAccountId?: string;
  onSelectAccount?: (accountId: string | "all") => void;
  currency: string;
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
  isDesktop: boolean;
  onBack?: () => void;
}

export function BudgetsView({
  vm,
  categories,
  accounts = [],
  selectedAccountId = "all",
  onSelectAccount,
  currency,
  lang,
  theme,
  t,
  isDesktop,
  onBack,
}: BudgetsViewProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<BudgetStatusDTO | null>(null);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [period, setPeriod] = useState<BudgetPeriod>("monthly");
  const [localError, setLocalError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const activeAccounts = accounts.filter((a) => !a.is_archived);
  const expenseCategories = categories.filter((c) => c.type === "expense");

  const openCreate = () => {
    setEditing(null);
    setAccountId(selectedAccountId !== "all" ? selectedAccountId : null);
    setCategoryId(null);
    setAmount("");
    setPeriod("monthly");
    setLocalError(null);
    setSheetOpen(true);
  };

  const openEdit = (item: BudgetStatusDTO) => {
    setEditing(item);
    setAccountId(item.budget.account_id ?? null);
    setCategoryId(item.budget.category_id);
    setAmount(String(item.budget.amount));
    setPeriod(item.budget.period);
    setLocalError(null);
    setSheetOpen(true);
  };

  const handleSave = async () => {
    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setLocalError(t.errAmountPositive);
      return;
    }
    setSaving(true);
    setLocalError(null);
    const ok = editing
      ? await vm.editBudget(editing.budget.id, {
          account_id: accountId,
          category_id: categoryId,
          amount: parsed,
          period,
        })
      : await vm.addBudget({
          account_id: accountId,
          category_id: categoryId,
          amount: parsed,
          period,
        });
    setSaving(false);
    if (ok) setSheetOpen(false);
  };

  const handleDelete = async () => {
    if (!editing) return;
    setSaving(true);
    await vm.deleteBudget(editing.budget.id);
    setSaving(false);
    setSheetOpen(false);
  };

  const cycleSubtitle =
    vm.startDate && vm.endDate
      ? `${vm.startDate} ${t.billingRangeTo} ${vm.endDate}`
      : undefined;

  // Compute overall monthly budget rollup (prefer overall budget if set to avoid double counting).
  const monthlyItems = vm.items.filter((it) => it.budget.period === "monthly");
  const overallMonthly = monthlyItems.find(
    (it) => it.budget.category_id === null,
  );
  const rollupLimit = overallMonthly
    ? overallMonthly.budget.amount
    : monthlyItems.reduce((sum, it) => sum + it.budget.amount, 0);
  const rollupSpent = overallMonthly
    ? overallMonthly.spent
    : monthlyItems.reduce((sum, it) => sum + it.spent, 0);
  const rollupPct =
    rollupLimit > 0 ? Math.round((rollupSpent / rollupLimit) * 100) : 0;
  const rollupRemaining = rollupLimit - rollupSpent;
  const heroBg = theme.mode === "dark" ? "#122427" : "#13373B";
  const heroBorder = theme.mode === "dark" ? "#214046" : "#1E4C52";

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
              {t.budgetsTitle}
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {cycleSubtitle ?? t.budgetsSubtitle}
            </Text>
          </View>
        </View>

        <View style={styles.controls}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.prev}
            style={[
              styles.iconNavBtn,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
            onPress={vm.prevMonth}
          >
            <Feather name="chevron-left" size={18} color={theme.text} />
          </Pressable>
          <Text style={[styles.monthText, { color: theme.text }]}>
            {formatMonthDisplay(vm.month, lang)}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.next}
            style={[
              styles.iconNavBtn,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
            onPress={vm.nextMonth}
          >
            <Feather name="chevron-right" size={18} color={theme.text} />
          </Pressable>
          <Pressable
            style={[styles.addBtn, { backgroundColor: theme.action }]}
            onPress={openCreate}
          >
            <Feather name="plus" size={16} color={theme.actionText} />
            <Text style={[styles.addText, { color: theme.actionText }]}>
              {t.addBudget}
            </Text>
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
        <BudgetsSkeleton theme={theme} />
      ) : vm.items.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View
            style={[styles.emptyIconWell, { backgroundColor: theme.surface }]}
          >
            <Feather name="pie-chart" size={24} color={theme.textSecondary} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            {t.emptyBudgetsTitle}
          </Text>
          <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
            {t.emptyBudgetsBody}
          </Text>
          <Pressable
            style={[styles.emptyCta, { backgroundColor: theme.action }]}
            onPress={openCreate}
          >
            <Text style={[styles.emptyCtaText, { color: theme.actionText }]}>
              {t.addBudget}
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.listWrap}>
          {rollupLimit > 0 && (
            <View
              style={[
                styles.heroCard,
                { backgroundColor: heroBg, borderColor: heroBorder },
              ]}
            >
              <View style={styles.heroTopRow}>
                <Text style={styles.heroLabel}>{t.budgetTotalTitle}</Text>
                <Text
                  style={[styles.heroPct, { fontVariant: ["tabular-nums"] }]}
                >
                  {rollupPct}%
                </Text>
              </View>
              <Text
                style={[styles.heroValue, { fontVariant: ["tabular-nums"] }]}
              >
                {formatCurrency(rollupSpent, currency, lang)}{" "}
                <Text style={styles.heroOf}>
                  {t.budgetOfTotal}{" "}
                  {formatCurrency(rollupLimit, currency, lang)}
                </Text>
              </Text>
              <View style={styles.heroTrack}>
                <View
                  style={[
                    styles.heroFill,
                    {
                      width: `${Math.min(100, Math.max(0, rollupPct))}%`,
                      backgroundColor:
                        rollupPct > 90
                          ? "#FF9393"
                          : rollupPct >= 70
                            ? "#FBBF24"
                            : "#85CCD1",
                    },
                  ]}
                />
              </View>
              <Text style={[styles.heroSub, { fontVariant: ["tabular-nums"] }]}>
                {rollupRemaining < 0
                  ? `${t.budgetOver}: ${formatCurrency(Math.abs(rollupRemaining), currency, lang)}`
                  : `${t.budgetRemaining}: ${formatCurrency(rollupRemaining, currency, lang)}`}
              </Text>
            </View>
          )}
          {vm.items.map((item) => (
            <View
              key={item.budget.id}
              style={[
                styles.card,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <BudgetProgressRow
                item={item}
                currency={currency}
                lang={lang}
                theme={theme}
                t={t}
                onPress={() => openEdit(item)}
              />
            </View>
          ))}
        </View>
      )}

      <BottomSheet
        visible={sheetOpen}
        title={editing ? t.editBudget : t.addBudget}
        closeLabel={t.cancel}
        theme={theme}
        onClose={() => setSheetOpen(false)}
        footer={
          <View style={styles.sheetFooter}>
            {editing ? (
              <Pressable
                style={[
                  styles.deleteBtn,
                  { backgroundColor: theme.expenseSoft },
                ]}
                onPress={() => void handleDelete()}
                disabled={saving}
              >
                <Feather name="trash-2" size={15} color={theme.expense} />
                <Text style={[styles.deleteText, { color: theme.expense }]}>
                  {t.delete}
                </Text>
              </Pressable>
            ) : (
              <View />
            )}
            <View style={styles.footerRight}>
              <Pressable
                style={styles.cancelBtn}
                onPress={() => setSheetOpen(false)}
                disabled={saving}
              >
                <Text
                  style={[styles.cancelText, { color: theme.textSecondary }]}
                >
                  {t.cancel}
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.saveBtn,
                  { backgroundColor: theme.action, opacity: saving ? 0.65 : 1 },
                ]}
                onPress={() => void handleSave()}
                disabled={saving}
              >
                <Text style={[styles.saveText, { color: theme.actionText }]}>
                  {saving ? t.saving : t.save}
                </Text>
              </Pressable>
            </View>
          </View>
        }
      >
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            {t.budgetPeriodLabel}
          </Text>
          <View style={[styles.segmented, { backgroundColor: theme.surface }]}>
            {(["monthly", "yearly"] as const).map((p) => {
              const active = period === p;
              return (
                <Pressable
                  key={p}
                  onPress={() => setPeriod(p)}
                  style={[
                    styles.segBtn,
                    active && {
                      backgroundColor: theme.card,
                      borderColor: theme.border,
                      borderWidth: 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.segText,
                      { color: active ? theme.actionInk : theme.textMuted },
                    ]}
                  >
                    {p === "monthly" ? t.monthly : t.yearly}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            {t.budgetAmountLabel}
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.ground,
                borderColor: theme.border,
                color: theme.text,
                fontVariant: ["tabular-nums"],
              },
            ]}
            placeholder={t.amountPlaceholder}
            placeholderTextColor={theme.textMuted}
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
            {t.categoryLabel}
          </Text>
          <View style={styles.chips}>
            <Pressable
              onPress={() => setCategoryId(null)}
              style={[
                styles.chip,
                {
                  backgroundColor:
                    categoryId === null ? theme.actionSoft : theme.surface,
                  borderColor:
                    categoryId === null ? theme.actionInk : theme.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: categoryId === null ? theme.actionInk : theme.text },
                ]}
              >
                {t.overallBudget}
              </Text>
            </Pressable>
            {expenseCategories.map((c) => {
              const active = categoryId === c.id;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => setCategoryId(c.id)}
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
        </View>

        {activeAccounts.length > 0 && (
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              {t.accountLabel}
            </Text>
            <View style={styles.chips}>
              <AppChip
                label={t.allAccounts}
                active={accountId === null}
                theme={theme}
                onPress={() => setAccountId(null)}
              />
              {activeAccounts.map((acc) => (
                <AppChip
                  key={acc.id}
                  label={acc.name}
                  active={accountId === acc.id}
                  theme={theme}
                  onPress={() => setAccountId(acc.id)}
                />
              ))}
            </View>
          </View>
        )}

        {(localError || vm.error) && (
          <View
            style={[styles.errorBanner, { backgroundColor: theme.expenseSoft }]}
          >
            <Feather name="alert-circle" size={15} color={theme.expense} />
            <Text style={[styles.errorText, { color: theme.expense }]}>
              {localError ?? vm.error}
            </Text>
          </View>
        )}
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, gap: 14 },
  contentDesktop: { paddingHorizontal: 32, paddingVertical: 24 },
  headerRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  headerText: { gap: 2 },
  title: { fontSize: 23, fontWeight: "800", letterSpacing: -0.4 },
  subtitle: { fontSize: 13 },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  iconNavBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  monthText: {
    fontSize: 15,
    fontWeight: "700",
    minWidth: 110,
    textAlign: "center",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 14,
    minHeight: 38,
  },
  addText: { fontSize: 13, fontWeight: "700" },
  listWrap: { gap: 12 },
  heroCard: { borderRadius: 18, borderWidth: 1, padding: 18, gap: 8 },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  heroLabel: { fontSize: 13, fontWeight: "700", color: "#A5D8DC" },
  heroPct: { fontSize: 14, fontWeight: "800", color: "#85CCD1" },
  heroValue: {
    fontSize: 24,
    fontWeight: "800",
    color: "#F4FAFA",
    letterSpacing: -0.5,
  },
  heroOf: { fontSize: 14, fontWeight: "600", color: "#86B9BE" },
  heroTrack: {
    height: 7,
    borderRadius: 99,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    overflow: "hidden",
    marginTop: 2,
  },
  heroFill: { height: 7, borderRadius: 99 },
  heroSub: { fontSize: 12, fontWeight: "600", color: "#CBECEF" },
  card: { borderRadius: 16, borderWidth: 1, padding: 16 },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  errorText: { fontSize: 13, fontWeight: "600", flex: 1 },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 32,
    alignItems: "center",
    gap: 10,
  },
  emptyIconWell: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 17, fontWeight: "700", textAlign: "center" },
  emptyBody: {
    fontSize: 14,
    textAlign: "center",
    maxWidth: 320,
    lineHeight: 20,
  },
  emptyCta: {
    marginTop: 6,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  emptyCtaText: { fontSize: 14, fontWeight: "700" },
  fieldGroup: { gap: 6 },
  fieldLabel: { fontSize: 13, fontWeight: "600" },
  segmented: { flexDirection: "row", borderRadius: 12, padding: 4, gap: 4 },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: "center",
    minHeight: 40,
    justifyContent: "center",
  },
  segText: { fontSize: 14, fontWeight: "700" },
  input: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 20,
    fontWeight: "800",
    minHeight: 48,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: {
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipText: { fontSize: 13, fontWeight: "600" },
  sheetFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    minHeight: 44,
    borderRadius: 10,
  },
  deleteText: { fontSize: 13, fontWeight: "700" },
  cancelBtn: { paddingHorizontal: 14, minHeight: 44, justifyContent: "center" },
  cancelText: { fontSize: 14, fontWeight: "600" },
  saveBtn: {
    borderRadius: 12,
    paddingHorizontal: 22,
    minHeight: 44,
    justifyContent: "center",
  },
  saveText: { fontSize: 14, fontWeight: "700" },
});
