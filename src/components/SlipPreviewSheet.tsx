import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { useDatePicker } from "../hooks/useDatePicker";
import type { CategoryDTO } from "../types/category";
import type { SlipAnalysis, SlipTransactionDraft } from "../types/slip";
import type { TransactionType } from "../types/transaction";
import type { Translations } from "../utils/i18n";
import { matchCategorySuggestion } from "../utils/slipCategoryMatch";
import type { ThemePalette } from "../utils/theme";
import { BottomSheet } from "./BottomSheet";
import { DatePickerField } from "./DatePickerField";
import { AppButton, AppCard, AppChip } from "./common";

const LOW_CONFIDENCE_THRESHOLD = 0.7;

interface SlipPreviewSheetProps {
  visible: boolean;
  analysis: SlipAnalysis | null;
  model?: string;
  cached?: boolean;
  categories: CategoryDTO[];
  theme: ThemePalette;
  t: Translations;
  onApply: (draft: SlipTransactionDraft) => void;
  onEditManually: () => void;
  onRetry: () => void;
  onCancel: () => void;
  onCreateCategory?: (
    name: string,
    type: TransactionType,
  ) => Promise<boolean | CategoryDTO | null>;
}

function isLowConfidence(
  confidence: Record<string, number> | undefined,
  field: string,
): boolean {
  if (!confidence) return false;
  const v = confidence[field];
  return typeof v === "number" && v < LOW_CONFIDENCE_THRESHOLD;
}

export function SlipPreviewSheet({
  visible,
  analysis,
  model,
  cached = false,
  categories,
  theme,
  t,
  onApply,
  onEditManually,
  onRetry,
  onCancel,
  onCreateCategory,
}: SlipPreviewSheetProps) {
  const [amountText, setAmountText] = useState("");
  const [currency, setCurrency] = useState("THB");
  const [date, setDate] = useState("");
  const [merchant, setMerchant] = useState("");
  const [txType, setTxType] = useState<TransactionType>("expense");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [creatingCategory, setCreatingCategory] = useState(false);

  const datePicker = useDatePicker(date, setDate);

  useEffect(() => {
    if (!visible || !analysis) return;
    setAmountText(
      Number.isFinite(analysis.amount) && analysis.amount > 0
        ? String(analysis.amount)
        : "",
    );
    setCurrency((analysis.currency || "THB").trim().toUpperCase());
    setDate(analysis.date || "");
    setMerchant(analysis.merchant || "");
    const nextType: TransactionType =
      analysis.type === "income" ? "income" : "expense";
    setTxType(nextType);
    const matched = matchCategorySuggestion(
      analysis.category_suggestion,
      categories,
      nextType,
    );
    setSelectedCategoryId(matched?.id ?? "");
  }, [analysis, categories, visible]);

  const suggestion = (analysis?.category_suggestion || "").trim();
  const matchedCategory = useMemo(
    () =>
      selectedCategoryId
        ? (categories.find((c) => c.id === selectedCategoryId) ?? null)
        : matchCategorySuggestion(suggestion, categories, txType),
    [categories, selectedCategoryId, suggestion, txType],
  );

  const parsedAmount = Number(amountText);
  const amountMissing = !Number.isFinite(parsedAmount) || parsedAmount <= 0;
  const lowAmount =
    amountMissing || isLowConfidence(analysis?.confidence, "amount");
  const lowDate = isLowConfidence(analysis?.confidence, "date");
  const lowMerchant = isLowConfidence(analysis?.confidence, "merchant");
  const lowType = isLowConfidence(analysis?.confidence, "type");
  const analyzedByFooter = t.slipAnalyzedByTemplate.replace(
    "{model}",
    model || "gemini-2.5-flash-lite",
  );

  const handleCreateCategory = async () => {
    if (!suggestion || !onCreateCategory || creatingCategory) return;
    setCreatingCategory(true);
    try {
      const created = await onCreateCategory(suggestion, txType);
      if (created && typeof created === "object" && created.id) {
        setSelectedCategoryId(created.id);
      }
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleApply = () => {
    if (!analysis) return;
    onApply({
      amount: Number.isFinite(parsedAmount) ? parsedAmount : 0,
      currency,
      date,
      merchantAsNote: merchant.trim(),
      type: txType,
      categorySuggestion: suggestion,
      categoryId: selectedCategoryId || matchedCategory?.id || undefined,
      confidence: analysis.confidence,
      rawText: analysis.raw_text,
    });
  };

  return (
    <BottomSheet
      visible={visible && Boolean(analysis)}
      title={t.slipPreviewTitle}
      closeLabel={t.cancel}
      theme={theme}
      onClose={onCancel}
    >
      {analysis ? (
        <View style={styles.body}>
          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {t.amountLabel} ({currency})
              </Text>
              {lowAmount ? (
                <Text style={[styles.checkHint, { color: theme.warning }]}>
                  {amountMissing ? t.noAmountDetected : t.checkThis}
                </Text>
              ) : null}
            </View>
            <TextInput
              accessibilityLabel={
                lowAmount
                  ? `${t.amountLabel} — ${t.slipNeedsCheckA11y}`
                  : t.amountLabel
              }
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="decimal-pad"
              placeholder={t.amountPlaceholder}
              placeholderTextColor={theme.textMuted}
              style={[
                styles.amountInput,
                {
                  color: theme.text,
                  backgroundColor: theme.surface,
                  borderColor: lowAmount ? theme.warning : theme.border,
                },
              ]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {t.expense} / {t.income}
              </Text>
              {lowType ? (
                <Text style={[styles.checkHint, { color: theme.warning }]}>
                  {t.checkThis}
                </Text>
              ) : null}
            </View>
            <View
              style={[
                styles.chipRow,
                lowType && {
                  borderColor: theme.warning,
                  borderWidth: 1,
                  borderRadius: 12,
                  padding: 6,
                },
              ]}
            >
              <AppChip
                label={t.expense}
                active={txType === "expense"}
                theme={theme}
                onPress={() => setTxType("expense")}
              />
              <AppChip
                label={t.income}
                active={txType === "income"}
                theme={theme}
                onPress={() => setTxType("income")}
              />
            </View>
          </View>

          <View
            accessibilityLabel={
              lowDate ? `${t.dateLabel} — ${t.slipNeedsCheckA11y}` : undefined
            }
            style={[
              styles.fieldGroup,
              lowDate && {
                borderColor: theme.warning,
                borderWidth: 1,
                borderRadius: 12,
                padding: 8,
              },
            ]}
          >
            {lowDate ? (
              <Text style={[styles.checkHint, { color: theme.warning }]}>
                {t.checkThis}
              </Text>
            ) : null}
            <DatePickerField
              label={t.dateLabel}
              picker={datePicker}
              todayLabel={t.today}
              yesterdayLabel={t.yesterday}
              theme={theme}
            />
          </View>

          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {t.slipMerchantNoteLabel}
              </Text>
              {lowMerchant ? (
                <Text style={[styles.checkHint, { color: theme.warning }]}>
                  {t.checkThis}
                </Text>
              ) : null}
            </View>
            <TextInput
              accessibilityLabel={
                lowMerchant
                  ? `${t.slipMerchantNoteLabel} — ${t.slipNeedsCheckA11y}`
                  : t.slipMerchantNoteLabel
              }
              value={merchant}
              onChangeText={setMerchant}
              placeholder={t.notePlaceholder}
              placeholderTextColor={theme.textMuted}
              style={[
                styles.textInput,
                {
                  color: theme.text,
                  backgroundColor: theme.surface,
                  borderColor: lowMerchant ? theme.warning : theme.border,
                },
              ]}
            />
          </View>

          {suggestion ? (
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {t.categoryLabel}
              </Text>
              <View style={styles.chipRow}>
                {matchedCategory ? (
                  <AppChip
                    label={matchedCategory.name}
                    active={selectedCategoryId === matchedCategory.id}
                    theme={theme}
                    onPress={() =>
                      setSelectedCategoryId((prev) =>
                        prev === matchedCategory.id ? "" : matchedCategory.id,
                      )
                    }
                  />
                ) : onCreateCategory ? (
                  <AppButton
                    label={t.createCategoryTemplate.replace(
                      "{name}",
                      suggestion,
                    )}
                    variant="soft"
                    size="sm"
                    icon="plus"
                    loading={creatingCategory}
                    theme={theme}
                    onPress={() => void handleCreateCategory()}
                  />
                ) : (
                  <AppChip
                    label={suggestion}
                    active={false}
                    theme={theme}
                    onPress={() => {}}
                  />
                )}
              </View>
            </View>
          ) : null}

          {analysis.warnings && analysis.warnings.length > 0 ? (
            <AppCard
              theme={theme}
              style={[styles.warningsCard, { borderColor: theme.warning }]}
            >
              <View style={styles.warningHeader}>
                <Feather name="alert-circle" size={14} color={theme.warning} />
                <Text style={[styles.warningTitle, { color: theme.warning }]}>
                  {t.slipWarningsTitle}
                </Text>
              </View>
              {analysis.warnings.map((w, idx) => (
                <Text
                  key={idx}
                  style={[styles.warningItem, { color: theme.textSecondary }]}
                >
                  • {w}
                </Text>
              ))}
            </AppCard>
          ) : null}

          <View style={styles.transparencyRow}>
            <Text style={[styles.transparencyText, { color: theme.textMuted }]}>
              {analyzedByFooter}
            </Text>
            {cached ? (
              <View
                style={[
                  styles.cachedTag,
                  {
                    backgroundColor: theme.actionSoft,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text
                  style={[styles.cachedTagText, { color: theme.actionInk }]}
                >
                  {t.slipCachedTag}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.actions}>
            <AppButton
              label={t.useTheseDetails}
              variant="primary"
              size="lg"
              fullWidth
              theme={theme}
              onPress={handleApply}
            />
            <AppButton
              label={t.editManually}
              variant="outline"
              size="md"
              fullWidth
              theme={theme}
              onPress={onEditManually}
            />
            <View style={styles.secondaryRow}>
              <AppButton
                label={t.retryAnalysis}
                variant="ghost"
                size="sm"
                icon="refresh-cw"
                theme={theme}
                onPress={onRetry}
              />
              <AppButton
                label={t.cancel}
                variant="ghost"
                size="sm"
                theme={theme}
                onPress={onCancel}
              />
            </View>
          </View>
        </View>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 12,
  },
  fieldGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
  },
  checkHint: {
    fontSize: 11,
    fontWeight: "700",
  },
  amountInput: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 22,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  textInput: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  warningsCard: {
    gap: 4,
    borderWidth: 1,
  },
  warningHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  warningTitle: {
    fontSize: 12,
    fontWeight: "700",
  },
  warningItem: {
    fontSize: 12,
  },
  actions: {
    gap: 8,
    marginTop: 4,
  },
  secondaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  transparencyRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 2,
  },
  transparencyText: {
    fontSize: 11,
    flexShrink: 1,
  },
  cachedTag: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  cachedTagText: {
    fontSize: 10,
    fontWeight: "700",
  },
});
