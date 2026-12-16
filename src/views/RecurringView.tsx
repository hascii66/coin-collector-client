import React, { useEffect, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { CategoryIcon } from "../components/CategoryIcon";
import {
  EditRecurringScopeSheet,
  type EditScopeSheetStep,
} from "../components/EditRecurringScopeSheet";
import { PendingRecurringBanner } from "../components/PendingRecurringBanner";
import { SkeletonRows } from "../components/SkeletonRows";
import { TransactionFormModal } from "../components/TransactionFormModal";
import { useRecurringEditScope } from "../hooks/useRecurringEditScope";
import {
  categoryTintPair,
  resolveCategoryColor,
} from "../utils/categoryColors";
import { getTodayISO } from "../utils/dateRange";
import { formatCurrency } from "../utils/format";
import { formatShortDate, type Translations } from "../utils/i18n";
import type { RecurringViewModel } from "../hooks/useRecurring";
import type { RecurringPendingViewModel } from "../hooks/useRecurringPending";
import type { RecurringPreviewViewModel } from "../hooks/useRecurringPreview";
import type { AccountDTO } from "../types/account";
import type { CategoryDTO } from "../types/category";
import type {
  RecurringEditScope,
  RecurringFrequency,
  RecurringRuleChanges,
  RecurringRuleDTO,
} from "../types/recurring";
import type { AppLanguage } from "../types/settings";
import type { ThemePalette } from "../utils/theme";

interface RecurringViewProps {
  vm: RecurringViewModel;
  previewVM?: RecurringPreviewViewModel;
  pendingVM?: RecurringPendingViewModel;
  categories: CategoryDTO[];
  accounts?: AccountDTO[];
  currency: string;
  firstDayOfMonth: number;
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
  isDesktop: boolean;
  onBack: () => void;
  onChanged?: () => void;
}

export function RecurringView({
  vm,
  previewVM,
  pendingVM,
  categories,
  accounts = [],
  currency,
  firstDayOfMonth,
  lang,
  theme,
  t,
  isDesktop,
  onBack,
  onChanged,
}: RecurringViewProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringRuleDTO | null>(null);
  const [scopeSheetOpen, setScopeSheetOpen] = useState(false);
  const [scopeStep, setScopeStep] = useState<EditScopeSheetStep>("scope");
  const [selectedScope, setSelectedScope] =
    useState<RecurringEditScope>("this_and_future");
  const [occurrenceDate, setOccurrenceDate] = useState("");
  const [occurrenceTouched, setOccurrenceTouched] = useState(false);
  const [pendingChanges, setPendingChanges] =
    useState<RecurringRuleChanges | null>(null);
  const [salaryAmount, setSalaryAmount] = useState("");
  const [salaryDay, setSalaryDay] = useState(String(firstDayOfMonth || 1));
  const [presetBusy, setPresetBusy] = useState(false);
  const [presetNotice, setPresetNotice] = useState<string | null>(null);

  const scopeVm = useRecurringEditScope(editing?.id ?? null, {
    fallbackDate: editing?.next_run_date,
    onApplied: async () => {
      await vm.refresh();
      await previewVM?.refresh();
      await pendingVM?.refresh();
      if (onChanged) onChanged();
    },
  });

  useEffect(() => {
    if (scopeSheetOpen && scopeStep === "scope" && editing?.id) {
      void scopeVm.previewScope();
    }
  }, [scopeSheetOpen, scopeStep, editing?.id]);

  useEffect(() => {
    if (
      scopeSheetOpen &&
      scopeStep === "scope" &&
      !occurrenceTouched &&
      scopeVm.defaultOccurrenceDate
    ) {
      setOccurrenceDate(scopeVm.defaultOccurrenceDate);
    }
  }, [
    scopeSheetOpen,
    scopeStep,
    occurrenceTouched,
    scopeVm.defaultOccurrenceDate,
  ]);

  const catById = useMemo(() => {
    const m = new Map<string, CategoryDTO>();
    for (const c of categories) m.set(c.id, c);
    return m;
  }, [categories]);

  const freqLabel = (f: RecurringFrequency) => {
    if (f === "daily") return t.freqDaily;
    if (f === "weekly") return t.freqWeekly;
    if (f === "yearly") return t.freqYearly;
    return t.freqMonthly;
  };

  const hasActiveSalaryRule = useMemo(() => {
    return vm.rules.some((r) => {
      if (!r.is_active || r.type !== "income" || r.frequency !== "monthly")
        return false;
      const cat = catById.get(r.category_id);
      const name = (cat?.name ?? "").trim().toLowerCase();
      return name === "salary" || name === "เงินเดือน";
    });
  }, [vm.rules, catById]);

  const handleSalaryPreset = async () => {
    const parsed = Number(salaryAmount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setPresetNotice(t.errAmountPositive);
      return;
    }
    const parsedDom = Math.min(
      31,
      Math.max(1, Math.trunc(Number(salaryDay) || firstDayOfMonth || 1)),
    );
    setPresetBusy(true);
    setPresetNotice(null);
    const res = await vm.createSalaryPreset({
      amount: parsed,
      day_of_month: parsedDom,
      start_date: getTodayISO(),
      note: lang === "th" ? "เงินเดือน" : "Salary",
      language: lang,
    });
    setPresetBusy(false);
    if (res) {
      setSalaryAmount("");
      setPresetNotice(
        res.created ? t.salaryPresetCreated : t.salaryPresetExists,
      );
      if (onChanged) onChanged();
    }
  };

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
          <Pressable
            accessibilityRole="button"
            onPress={onBack}
            style={[
              styles.backBtn,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Feather name="arrow-left" size={18} color={theme.text} />
          </Pressable>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>
              {t.recurringTitle}
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {t.recurringSubtitle}
            </Text>
          </View>
        </View>

        <Pressable
          style={[styles.addBtn, { backgroundColor: theme.action }]}
          onPress={() => {
            setEditing(null);
            setSheetOpen(true);
          }}
        >
          <Feather name="plus" size={16} color={theme.actionText} />
          <Text style={[styles.addText, { color: theme.actionText }]}>
            {t.addRecurring}
          </Text>
        </Pressable>
      </View>

      {pendingVM && pendingVM.pendingCount > 0 && (
        <PendingRecurringBanner
          count={pendingVM.pendingCount}
          theme={theme}
          t={t}
          onPress={pendingVM.openSheet}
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

      <View
        style={[
          styles.presetCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={styles.presetHeader}>
          <View
            style={[
              styles.presetIconWell,
              { backgroundColor: theme.incomeSoft },
            ]}
          >
            <Feather name="briefcase" size={18} color={theme.income} />
          </View>
          <View style={styles.presetTextCol}>
            <Text style={[styles.presetTitle, { color: theme.text }]}>
              {t.salaryPresetTitle}
            </Text>
            <Text style={[styles.presetBody, { color: theme.textSecondary }]}>
              {hasActiveSalaryRule ? t.salaryPresetExists : t.salaryPresetBody}
            </Text>
          </View>
        </View>

        {!hasActiveSalaryRule && (
          <View style={styles.presetControls}>
            <TextInput
              style={[
                styles.presetInput,
                styles.presetAmtInput,
                {
                  backgroundColor: theme.ground,
                  borderColor: theme.border,
                  color: theme.text,
                  fontVariant: ["tabular-nums"],
                },
              ]}
              keyboardType="decimal-pad"
              placeholder={`${t.salaryAmountPlaceholder} (${currency})`}
              placeholderTextColor={theme.textMuted}
              value={salaryAmount}
              onChangeText={setSalaryAmount}
            />
            <TextInput
              style={[
                styles.presetInput,
                styles.presetDayInput,
                {
                  backgroundColor: theme.ground,
                  borderColor: theme.border,
                  color: theme.text,
                  fontVariant: ["tabular-nums"],
                },
              ]}
              keyboardType="number-pad"
              placeholder={t.salaryPaydayLabel}
              placeholderTextColor={theme.textMuted}
              value={salaryDay}
              onChangeText={setSalaryDay}
            />
            <Pressable
              style={[
                styles.presetBtn,
                {
                  backgroundColor: theme.action,
                  opacity: presetBusy ? 0.65 : 1,
                },
              ]}
              disabled={presetBusy}
              onPress={() => void handleSalaryPreset()}
            >
              <Text style={[styles.presetBtnText, { color: theme.actionText }]}>
                {presetBusy ? t.saving : t.salaryPresetCta}
              </Text>
            </Pressable>
          </View>
        )}

        {presetNotice && (
          <Text style={[styles.presetNotice, { color: theme.actionInk }]}>
            {presetNotice}
          </Text>
        )}
      </View>

      {vm.loading ? (
        <SkeletonRows count={4} theme={theme} />
      ) : vm.rules.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View
            style={[styles.emptyIconWell, { backgroundColor: theme.surface }]}
          >
            <Feather name="repeat" size={24} color={theme.textSecondary} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            {t.emptyRecurringTitle}
          </Text>
          <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
            {t.emptyRecurringBody}
          </Text>
          <Pressable
            style={[styles.emptyCta, { backgroundColor: theme.action }]}
            onPress={() => {
              setEditing(null);
              setSheetOpen(true);
            }}
          >
            <Text style={[styles.emptyCtaText, { color: theme.actionText }]}>
              {t.addRecurring}
            </Text>
          </Pressable>
        </View>
      ) : (
        <View
          style={[
            styles.listCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          {vm.rules.map((rule, idx) => {
            const cat = catById.get(rule.category_id);
            const catName = cat?.name ?? t.categoryLabel;
            const isInc = rule.type === "income";
            const tint = categoryTintPair(
              resolveCategoryColor(cat?.color, cat?.icon, catName, rule.type),
              theme.mode,
            );
            const projected = previewVM?.byRuleId.get(rule.id) ?? [];
            return (
              <View
                key={rule.id}
                style={[
                  idx < vm.rules.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: theme.border,
                  },
                ]}
              >
                <Pressable
                  onPress={() => {
                    setEditing(rule);
                    setSelectedScope("this_and_future");
                    setOccurrenceDate(rule.next_run_date || getTodayISO());
                    setOccurrenceTouched(false);
                    setPendingChanges(null);
                    setScopeStep("scope");
                    setScopeSheetOpen(true);
                    scopeVm.clearError();
                  }}
                  style={({ pressed }) => [
                    styles.row,
                    pressed && { backgroundColor: theme.surface },
                  ]}
                >
                  <View style={[styles.iconWell, { backgroundColor: tint.bg }]}>
                    <CategoryIcon
                      icon={cat?.icon}
                      categoryName={catName}
                      type={rule.type}
                      size={18}
                      color={tint.fg}
                    />
                  </View>

                  <View style={styles.info}>
                    <Text style={[styles.catName, { color: theme.text }]}>
                      {catName}
                    </Text>
                    <Text style={[styles.meta, { color: theme.textSecondary }]}>
                      {freqLabel(rule.frequency)}
                      {rule.interval_count > 1
                        ? ` ×${rule.interval_count}`
                        : ""}{" "}
                      · {t.nextRunLabel}: {rule.next_run_date}
                    </Text>
                    {rule.note ? (
                      <Text
                        numberOfLines={1}
                        style={[styles.note, { color: theme.textMuted }]}
                      >
                        {rule.note}
                      </Text>
                    ) : null}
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
                    {formatCurrency(rule.amount, currency, lang)}
                  </Text>
                </Pressable>

                <View style={styles.previewBox}>
                  <Text
                    style={[styles.previewTitle, { color: theme.textMuted }]}
                  >
                    {t.next30Days} ({projected.length})
                  </Text>
                  {projected.length === 0 ? (
                    <Text
                      style={[styles.previewEmpty, { color: theme.textMuted }]}
                    >
                      {t.noUpcoming30Days}
                    </Text>
                  ) : (
                    <View style={styles.previewChips}>
                      {projected.slice(0, 6).map((occ) => (
                        <View
                          key={`${occ.rule_id}:${occ.projected_date}`}
                          style={[
                            styles.previewChip,
                            {
                              backgroundColor: theme.surface,
                              borderColor: theme.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.previewChipText,
                              { color: theme.textSecondary },
                            ]}
                          >
                            {formatShortDate(occ.projected_date, lang)}
                          </Text>
                        </View>
                      ))}
                      {projected.length > 6 && (
                        <Text
                          style={[
                            styles.previewMore,
                            { color: theme.textMuted },
                          ]}
                        >
                          +{projected.length - 6}
                        </Text>
                      )}
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      )}

      <EditRecurringScopeSheet
        visible={scopeSheetOpen}
        step={scopeStep}
        rule={editing}
        categories={categories}
        currency={currency}
        lang={lang}
        scope={selectedScope}
        occurrenceDate={occurrenceDate || scopeVm.defaultOccurrenceDate}
        occurrences={scopeVm.occurrences}
        occurrencesLoading={scopeVm.occurrencesLoading}
        defaultOccurrenceDate={scopeVm.defaultOccurrenceDate}
        hasProjectedOccurrences={scopeVm.hasProjectedOccurrences}
        pendingChanges={pendingChanges}
        busy={scopeVm.applying}
        error={scopeVm.error}
        theme={theme}
        t={t}
        onChangeScope={setSelectedScope}
        onChangeOccurrenceDate={(iso) => {
          setOccurrenceTouched(true);
          setOccurrenceDate(iso);
        }}
        onContinueToForm={() => {
          if (!occurrenceDate) setOccurrenceDate(scopeVm.defaultOccurrenceDate);
          setScopeSheetOpen(false);
          setSheetOpen(true);
        }}
        onBackToForm={() => {
          setScopeSheetOpen(false);
          setSheetOpen(true);
        }}
        onConfirmApply={async () => {
          if (!editing || !pendingChanges) return;
          const resolvedDate =
            selectedScope === "rule"
              ? undefined
              : occurrenceDate || scopeVm.defaultOccurrenceDate;
          const res = await scopeVm.applyEdit({
            scope: selectedScope,
            ...(resolvedDate ? { occurrence_date: resolvedDate } : {}),
            changes: pendingChanges,
          });
          if (res) {
            setScopeSheetOpen(false);
            setEditing(null);
            setPendingChanges(null);
            setPresetNotice(
              res.scope === "this_and_future"
                ? t.splitRuleCreated
                : t.appliedSuccess,
            );
          }
        }}
        onClose={() => {
          setScopeSheetOpen(false);
          setPendingChanges(null);
        }}
      />

      <TransactionFormModal
        visible={sheetOpen}
        editing={null}
        categories={categories}
        accounts={accounts}
        submitError={vm.error}
        theme={theme}
        t={t}
        recurringMode
        editingRecurring={editing}
        onClose={() => setSheetOpen(false)}
        onSubmitRecurring={async (input) => {
          if (editing) {
            setPendingChanges(input);
            setSheetOpen(false);
            setScopeStep("confirm");
            setScopeSheetOpen(true);
            return true;
          }
          const ok = await vm.addRule(input);
          if (ok && onChanged) onChanged();
          return ok;
        }}
        onDelete={async (id) => {
          await vm.deleteRule(id);
          if (onChanged) onChanged();
        }}
      />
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
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flexShrink: 1,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 21, fontWeight: "800", letterSpacing: -0.3 },
  subtitle: { fontSize: 13 },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 14,
    minHeight: 40,
  },
  addText: { fontSize: 13, fontWeight: "700" },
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
  listCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  iconWell: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  info: { flex: 1, gap: 2 },
  catName: { fontSize: 15, fontWeight: "700" },
  meta: { fontSize: 12, fontWeight: "600" },
  note: { fontSize: 12 },
  amount: { fontSize: 15, fontWeight: "800" },
  presetCard: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 12 },
  presetHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  presetIconWell: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  presetTextCol: { flex: 1, gap: 2 },
  presetTitle: { fontSize: 15, fontWeight: "800" },
  presetBody: { fontSize: 13 },
  presetControls: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    alignItems: "center",
  },
  presetInput: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    minHeight: 42,
  },
  presetAmtInput: { flex: 1, minWidth: 150 },
  presetDayInput: { width: 64, textAlign: "center" },
  presetBtn: {
    borderRadius: 10,
    paddingHorizontal: 14,
    minHeight: 42,
    justifyContent: "center",
  },
  presetBtnText: { fontSize: 13, fontWeight: "700" },
  presetNotice: { fontSize: 12, fontWeight: "700" },
  previewBox: { paddingHorizontal: 16, paddingBottom: 12, gap: 6 },
  previewTitle: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  previewEmpty: { fontSize: 12 },
  previewChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  previewChip: {
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  previewChipText: { fontSize: 11, fontWeight: "600" },
  previewMore: { fontSize: 11, fontWeight: "700" },
});
