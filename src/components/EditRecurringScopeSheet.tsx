import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { AppButton, AppCard, AppChip } from "./common";
import { BottomSheet } from "./BottomSheet";
import { DatePickerField } from "./DatePickerField";
import { useDatePicker } from "../hooks/useDatePicker";
import { formatCurrency } from "../utils/format";
import { isValidISODate } from "../utils/dateRange";
import { formatShortDate, type Translations } from "../utils/i18n";
import type { CategoryDTO } from "../types/category";
import type {
  RecurringEditScope,
  RecurringFamilyOccurrenceDTO,
  RecurringRuleChanges,
  RecurringRuleDTO,
} from "../types/recurring";
import type { AppLanguage } from "../types/settings";
import type { ThemePalette } from "../utils/theme";

export type EditScopeSheetStep = "scope" | "confirm";

interface EditRecurringScopeSheetProps {
  visible: boolean;
  step: EditScopeSheetStep;
  rule: RecurringRuleDTO | null;
  categories: CategoryDTO[];
  currency: string;
  lang: AppLanguage;
  scope: RecurringEditScope;
  occurrenceDate: string;
  occurrences: RecurringFamilyOccurrenceDTO[];
  occurrencesLoading: boolean;
  defaultOccurrenceDate: string;
  hasProjectedOccurrences: boolean;
  pendingChanges: RecurringRuleChanges | null;
  busy?: boolean;
  error?: string | null;
  theme: ThemePalette;
  t: Translations;
  onChangeScope: (next: RecurringEditScope) => void;
  onChangeOccurrenceDate: (iso: string) => void;
  onContinueToForm: () => void;
  onBackToForm: () => void;
  onConfirmApply: () => Promise<void> | void;
  onClose: () => void;
}

export function EditRecurringScopeSheet({
  visible,
  step,
  rule,
  categories,
  currency,
  lang,
  scope,
  occurrenceDate,
  occurrences,
  occurrencesLoading,
  defaultOccurrenceDate,
  hasProjectedOccurrences,
  pendingChanges,
  busy = false,
  error,
  theme,
  t,
  onChangeScope,
  onChangeOccurrenceDate,
  onContinueToForm,
  onBackToForm,
  onConfirmApply,
  onClose,
}: EditRecurringScopeSheetProps) {
  const [localError, setLocalError] = useState<string | null>(null);
  const picker = useDatePicker(
    occurrenceDate || defaultOccurrenceDate,
    onChangeOccurrenceDate,
  );

  useEffect(() => {
    const nextVal = occurrenceDate || defaultOccurrenceDate;
    if (nextVal && picker.value !== nextVal) {
      picker.setFromISO(nextVal);
    }
  }, [occurrenceDate, defaultOccurrenceDate]);

  useEffect(() => {
    if (visible) setLocalError(null);
  }, [visible, step]);

  const projectedOptions = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of occurrences) {
      if (item.status === "projected" && !seen.has(item.effective_date)) {
        seen.add(item.effective_date);
        out.push(item.effective_date);
        if (out.length >= 4) break;
      }
    }
    return out;
  }, [occurrences]);

  if (!rule) return null;

  const scopeOptions: {
    key: RecurringEditScope;
    label: string;
    desc: string;
  }[] = [
    { key: "this", label: t.scopeThisOnly, desc: t.scopeThisDesc },
    {
      key: "this_and_future",
      label: t.scopeThisAndFuture,
      desc: t.scopeThisAndFutureDesc,
    },
    { key: "rule", label: t.scopeRuleOnly, desc: t.scopeRuleDesc },
  ];

  const activeOpt =
    scopeOptions.find((o) => o.key === scope) ?? scopeOptions[0];
  const needsOccurrenceDate = scope === "this" || scope === "this_and_future";
  const resolvedDate = occurrenceDate || defaultOccurrenceDate;

  const handleNext = () => {
    if (needsOccurrenceDate) {
      const candidate = picker.value.trim();
      if (!isValidISODate(candidate)) {
        setLocalError(t.errInvalidDate);
        return;
      }
      onChangeOccurrenceDate(candidate);
    }
    setLocalError(null);
    onContinueToForm();
  };

  const confirmCtaLabel =
    scope === "this"
      ? t.applyToThisOccurrence
      : scope === "this_and_future"
        ? t.applyToThisAndFuture
        : t.save;

  const summaryCategory =
    categories.find(
      (c) => c.id === (pendingChanges?.category_id ?? rule.category_id),
    )?.name ?? t.categoryLabel;
  const summaryType = pendingChanges?.type ?? rule.type;
  const summaryAmount = pendingChanges?.amount ?? rule.amount;
  const summaryNote = pendingChanges?.note ?? rule.note;

  return (
    <BottomSheet
      visible={visible}
      title={t.editRecurringRuleTitle}
      closeLabel={t.cancel}
      theme={theme}
      onClose={onClose}
      footer={
        step === "scope" ? (
          <View style={styles.footerRow}>
            <AppButton
              label={t.cancel}
              variant="outline"
              theme={theme}
              onPress={onClose}
              style={styles.footerBtn}
            />
            <AppButton
              label={t.next}
              variant="primary"
              theme={theme}
              onPress={handleNext}
              style={styles.footerBtn}
            />
          </View>
        ) : (
          <View style={styles.footerRow}>
            <AppButton
              label={t.prev}
              variant="outline"
              disabled={busy}
              theme={theme}
              onPress={onBackToForm}
              style={styles.footerBtn}
            />
            <AppButton
              label={confirmCtaLabel}
              variant="primary"
              loading={busy}
              theme={theme}
              onPress={() => void onConfirmApply()}
              style={styles.footerBtn}
            />
          </View>
        )
      }
    >
      <View style={styles.body}>
        {step === "scope" ? (
          <>
            <View style={styles.chipRow}>
              {scopeOptions.map((opt) => (
                <AppChip
                  key={opt.key}
                  label={opt.label}
                  active={scope === opt.key}
                  theme={theme}
                  onPress={() => {
                    setLocalError(null);
                    onChangeScope(opt.key);
                  }}
                />
              ))}
            </View>

            <View
              style={[
                styles.explainBox,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.explainTitle, { color: theme.text }]}>
                {activeOpt.label}
              </Text>
              <Text
                style={[styles.explainBody, { color: theme.textSecondary }]}
              >
                {activeOpt.desc}
              </Text>
            </View>

            {needsOccurrenceDate && (
              <View style={styles.dateSection}>
                <DatePickerField
                  label={t.selectOccurrenceDate}
                  todayLabel={t.today}
                  yesterdayLabel={t.yesterday}
                  doneLabel={t.done}
                  picker={picker}
                  theme={theme}
                  allowFuture
                  showQuickChips={false}
                />

                {!occurrencesLoading && !hasProjectedOccurrences ? (
                  <Text style={[styles.hintText, { color: theme.textMuted }]}>
                    {t.noProjectedOccurrencesInRange}
                  </Text>
                ) : projectedOptions.length > 0 ? (
                  <View style={styles.projectedChips}>
                    {projectedOptions.map((iso, idx) => (
                      <AppChip
                        key={iso}
                        label={
                          idx === 0
                            ? `${t.nextOccurrence}: ${formatShortDate(iso, lang)}`
                            : formatShortDate(iso, lang)
                        }
                        active={resolvedDate === iso}
                        theme={theme}
                        onPress={() => {
                          picker.setFromISO(iso);
                          onChangeOccurrenceDate(iso);
                        }}
                      />
                    ))}
                  </View>
                ) : null}
              </View>
            )}

            {scope === "this_and_future" && (
              <View
                style={[
                  styles.warningBox,
                  {
                    backgroundColor: theme.warningBg,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Feather
                  name="alert-triangle"
                  size={15}
                  color={theme.warningText}
                />
                <Text
                  style={[styles.warningText, { color: theme.warningText }]}
                >
                  {t.splitWarningTemplate.replace("{date}", resolvedDate)}
                </Text>
              </View>
            )}
          </>
        ) : (
          <>
            <AppCard theme={theme} style={styles.summaryCard}>
              <Text style={[styles.summaryScope, { color: theme.actionInk }]}>
                {activeOpt.label}
              </Text>
              {needsOccurrenceDate && (
                <Text
                  style={[styles.summaryDate, { color: theme.textSecondary }]}
                >
                  {t.selectOccurrenceDate}: {resolvedDate}
                </Text>
              )}
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryCat, { color: theme.text }]}>
                  {summaryCategory}
                </Text>
                <Text
                  style={[
                    styles.summaryAmt,
                    {
                      color:
                        summaryType === "income"
                          ? theme.income
                          : theme.expense,
                      fontVariant: ["tabular-nums"],
                    },
                  ]}
                >
                  {summaryType === "income" ? "+" : "-"}
                  {formatCurrency(Number(summaryAmount || 0), currency, lang)}
                </Text>
              </View>
              {summaryNote ? (
                <Text style={[styles.summaryNote, { color: theme.textMuted }]}>
                  {summaryNote}
                </Text>
              ) : null}
            </AppCard>

            {scope === "this_and_future" && (
              <View
                style={[
                  styles.warningBox,
                  {
                    backgroundColor: theme.warningBg,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Feather
                  name="alert-triangle"
                  size={15}
                  color={theme.warningText}
                />
                <Text
                  style={[styles.warningText, { color: theme.warningText }]}
                >
                  {t.splitWarningTemplate.replace("{date}", resolvedDate)}
                </Text>
              </View>
            )}
          </>
        )}

        {(localError || error) && (
          <View
            style={[
              styles.errorBox,
              { backgroundColor: theme.expenseSoft, borderColor: theme.expense },
            ]}
          >
            <Text style={[styles.errorText, { color: theme.expense }]}>
              {localError || error}
            </Text>
          </View>
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  explainBox: { borderRadius: 12, borderWidth: 1, padding: 12, gap: 4 },
  explainTitle: { fontSize: 14, fontWeight: "700" },
  explainBody: { fontSize: 13, lineHeight: 18 },
  dateSection: { gap: 8 },
  projectedChips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  hintText: { fontSize: 12 },
  warningBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  warningText: { flex: 1, fontSize: 12, fontWeight: "600", lineHeight: 17 },
  summaryCard: { padding: 14, gap: 6 },
  summaryScope: { fontSize: 12, fontWeight: "800" },
  summaryDate: { fontSize: 12, fontWeight: "600" },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  summaryCat: { fontSize: 15, fontWeight: "700", flex: 1 },
  summaryAmt: { fontSize: 15, fontWeight: "800" },
  summaryNote: { fontSize: 12 },
  errorBox: { borderRadius: 10, borderWidth: 1, padding: 10 },
  errorText: { fontSize: 12, fontWeight: "600" },
  footerRow: { flexDirection: "row", gap: 10 },
  footerBtn: { flex: 1 },
});
