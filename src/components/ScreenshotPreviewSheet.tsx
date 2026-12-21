import React, { useMemo, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { useDatePicker } from "../hooks/useDatePicker";
import type { CategoryDTO } from "../types/category";
import {
  formatSourceAppLabel,
  type ScreenshotAnalysis,
  type ScreenshotEditableItem,
  type ScreenshotImportResult,
} from "../types/slip";
import type { TransactionType } from "../types/transaction";
import type { TripMember } from "../types/trip";
import { formatCurrency } from "../utils/format";
import type { Translations } from "../utils/i18n";
import { matchCategorySuggestion } from "../utils/slipCategoryMatch";
import type { ThemePalette } from "../utils/theme";
import { BottomSheet } from "./BottomSheet";
import { DatePickerField } from "./DatePickerField";
import { AppButton, AppCard, AppChip } from "./common";

const LOW_CONFIDENCE_THRESHOLD = 0.7;
const EMPTY_MEMBERS: TripMember[] = [];

interface ScreenshotPreviewSheetProps {
  visible: boolean;
  analysis: ScreenshotAnalysis | null;
  items: ScreenshotEditableItem[];
  importing?: boolean;
  importProgress?: { done: number; total: number } | null;
  importResult?: ScreenshotImportResult | null;
  rateLimitRemainingSec?: number;
  model?: string;
  cached?: boolean;
  categories: CategoryDTO[];
  tripMode?: boolean;
  tripMembers?: TripMember[];
  recorderUserId?: string;
  theme: ThemePalette;
  t: Translations;
  onToggleItem: (index: number) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onEditItem: (index: number, patch: Partial<ScreenshotEditableItem>) => void;
  onImportSelected: () => void;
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

function isTipItem(item: ScreenshotEditableItem): boolean {
  const hay =
    `${item.merchant} ${item.note} ${item.category_suggestion}`.toLowerCase();
  return /\btip\b|ทิป/.test(hay);
}

interface RowDateEditorProps {
  date: string;
  onChangeDate: (next: string) => void;
  theme: ThemePalette;
  t: Translations;
}

function RowDateEditor({ date, onChangeDate, theme, t }: RowDateEditorProps) {
  const picker = useDatePicker(date, onChangeDate);
  return (
    <DatePickerField
      label={t.dateLabel}
      picker={picker}
      todayLabel={t.today}
      yesterdayLabel={t.yesterday}
      theme={theme}
    />
  );
}

export function ScreenshotPreviewSheet({
  visible,
  analysis,
  items,
  importing = false,
  importProgress = null,
  importResult = null,
  rateLimitRemainingSec = 0,
  model,
  cached = false,
  categories,
  tripMode = false,
  tripMembers = EMPTY_MEMBERS,
  recorderUserId = "",
  theme,
  t,
  onToggleItem,
  onSelectAll,
  onDeselectAll,
  onEditItem,
  onImportSelected,
  onEditManually,
  onRetry,
  onCancel,
  onCreateCategory,
}: ScreenshotPreviewSheetProps) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [creatingForIndex, setCreatingForIndex] = useState<number | null>(null);

  const acceptedMembers = useMemo(
    () =>
      tripMembers.filter(
        (m): m is TripMember & { user_id: string } =>
          Boolean(m.user_id) && m.status === "accepted" && !m.left_at,
      ),
    [tripMembers],
  );

  const selectedCount = useMemo(
    () =>
      items.filter(
        (it) =>
          it.selected &&
          it.importStatus !== "imported" &&
          it.importStatus !== "duplicate",
      ).length,
    [items],
  );
  const totalSelectedChecked = useMemo(
    () => items.filter((it) => it.selected).length,
    [items],
  );
  const currency = useMemo(
    () => (items[0]?.currency || "THB").trim().toUpperCase(),
    [items],
  );
  const totalAmount = useMemo(
    () =>
      analysis?.summary?.total_amount ??
      items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0),
    [analysis?.summary?.total_amount, items],
  );
  const sourceLabel = formatSourceAppLabel(analysis?.source_app);
  const detectedLabel = t.detectedAsAppTemplate.replace("{app}", sourceLabel);
  const summaryLabel = t.screenshotSummaryTemplate
    .replace(
      "{n}",
      String(analysis?.summary?.transaction_count ?? items.length),
    )
    .replace("{amount}", formatCurrency(totalAmount, currency));
  const dateRange = analysis?.summary?.date_range;
  const dateRangeText =
    dateRange && dateRange.length >= 2 && dateRange[0] && dateRange[1]
      ? dateRange[0] === dateRange[1]
        ? dateRange[0]
        : `${dateRange[0]} – ${dateRange[1]}`
      : "";
  const analyzedByFooter = t.slipAnalyzedByTemplate.replace(
    "{model}",
    model || "gemini-3.5-flash-lite",
  );
  const done = Boolean(importResult);
  const rateLimited = rateLimitRemainingSec > 0;
  const formatMmSs = (secs: number) => {
    const clamped = Math.max(0, Math.ceil(secs));
    const m = Math.floor(clamped / 60);
    const s = clamped % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };
  const countdownText = rateLimited
    ? t.slipRetryCountdownTemplate.replace(
        "{time}",
        formatMmSs(rateLimitRemainingSec),
      )
    : null;
  const retryableCount = useMemo(
    () =>
      items.filter(
        (it) =>
          it.selected &&
          it.importStatus !== "imported" &&
          it.importStatus !== "duplicate",
      ).length,
    [items],
  );
  const hasFailed = Boolean(importResult && importResult.failed > 0);
  const summaryToast = importResult
    ? t.partialImportSummaryTemplate
        .replace("{imported}", String(importResult.imported))
        .replace("{skipped}", String(importResult.duplicates))
        .replace("{failed}", String(importResult.failed)) +
      ((importResult.queued ?? 0) > 0
        ? ` · ${t.queuedOfflineStatus}: ${importResult.queued}`
        : "")
    : null;

  const handleCreateCategory = async (
    idx: number,
    suggestion: string,
    txType: TransactionType,
  ) => {
    if (!suggestion || !onCreateCategory || creatingForIndex !== null) return;
    setCreatingForIndex(idx);
    try {
      const created = await onCreateCategory(suggestion, txType);
      if (created && typeof created === "object" && created.id) {
        onEditItem(idx, { categoryId: created.id });
      }
    } finally {
      setCreatingForIndex(null);
    }
  };

  const footer = (
    <View style={styles.footerActions}>
      {done && (hasFailed || retryableCount > 0) && retryableCount > 0 ? (
        <AppButton
          label={t.retryFailedTemplate.replace("{n}", String(retryableCount))}
          variant="primary"
          size="lg"
          fullWidth
          disabled={importing || rateLimited}
          theme={theme}
          onPress={onImportSelected}
        />
      ) : null}
      {done ? (
        <AppButton
          label={t.done}
          variant={hasFailed && retryableCount > 0 ? "outline" : "primary"}
          size="lg"
          fullWidth
          theme={theme}
          onPress={onCancel}
        />
      ) : (
        <AppButton
          label={
            importing && importProgress
              ? t.importingProgressTemplate
                  .replace("{done}", String(importProgress.done))
                  .replace("{total}", String(importProgress.total))
              : t.importSelectedTemplate.replace("{n}", String(selectedCount))
          }
          variant="primary"
          size="lg"
          fullWidth
          loading={importing}
          disabled={importing || selectedCount === 0 || rateLimited}
          theme={theme}
          onPress={onImportSelected}
        />
      )}
      {!done && (
        <AppButton
          label={t.editManually}
          variant="outline"
          size="md"
          fullWidth
          disabled={importing}
          theme={theme}
          onPress={onEditManually}
        />
      )}
      <View style={styles.secondaryRow}>
        {!done && (
          <AppButton
            label={t.retryAnalysis}
            variant="ghost"
            size="sm"
            icon="refresh-cw"
            disabled={importing}
            theme={theme}
            onPress={onRetry}
          />
        )}
        <AppButton
          label={t.cancel}
          variant="ghost"
          size="sm"
          disabled={importing}
          theme={theme}
          onPress={onCancel}
        />
      </View>
    </View>
  );

  return (
    <BottomSheet
      visible={visible && Boolean(analysis)}
      title={t.screenshotPreviewTitle}
      closeLabel={t.cancel}
      theme={theme}
      onClose={onCancel}
      footer={analysis ? footer : undefined}
    >
      {analysis ? (
        <View style={styles.body}>
          <AppCard theme={theme} style={styles.headerCard}>
            <View style={styles.headerBadges}>
              <View
                style={[
                  styles.sourceBadge,
                  {
                    backgroundColor: theme.actionSoft,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Feather name="smartphone" size={12} color={theme.actionInk} />
                <Text
                  style={[styles.sourceBadgeText, { color: theme.actionInk }]}
                >
                  {detectedLabel}
                </Text>
              </View>
              {cached ? (
                <View
                  style={[
                    styles.cachedTag,
                    {
                      backgroundColor: theme.surface,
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
            <Text
              style={[
                styles.summaryText,
                { color: theme.text, fontVariant: ["tabular-nums"] },
              ]}
            >
              {summaryLabel}
            </Text>
            {dateRangeText ? (
              <Text
                style={[
                  styles.dateRangeText,
                  { color: theme.textSecondary, fontVariant: ["tabular-nums"] },
                ]}
              >
                {dateRangeText}
              </Text>
            ) : null}
            <Text style={[styles.hintText, { color: theme.textMuted }]}>
              {t.onePerMerchantHint} · {t.sameScreenshotGroupHint}
            </Text>
          </AppCard>

          {countdownText ? (
            <AppCard
              theme={theme}
              style={[styles.resultBanner, { borderColor: theme.warning }]}
            >
              <Text style={[styles.resultBannerText, { color: theme.warning }]}>
                {`${t.rateLimitPauseHint} · ${countdownText}`}
              </Text>
            </AppCard>
          ) : null}

          {summaryToast ? (
            <AppCard
              theme={theme}
              style={[
                styles.resultBanner,
                {
                  borderColor:
                    importResult && importResult.failed > 0
                      ? theme.warning
                      : theme.income,
                },
              ]}
            >
              <Text style={[styles.resultBannerText, { color: theme.text }]}>
                {summaryToast}
              </Text>
            </AppCard>
          ) : null}

          {analysis.summary?.warnings &&
          analysis.summary.warnings.length > 0 ? (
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
              {analysis.summary.warnings.map((w, idx) => (
                <Text
                  key={idx}
                  style={[styles.warningItem, { color: theme.textSecondary }]}
                >
                  {`• ${w}`}
                </Text>
              ))}
            </AppCard>
          ) : null}

          <View style={styles.selectRow}>
            <AppButton
              label={t.selectAll}
              variant="ghost"
              size="sm"
              disabled={importing || totalSelectedChecked === items.length}
              theme={theme}
              onPress={onSelectAll}
            />
            <AppButton
              label={t.deselectAll}
              variant="ghost"
              size="sm"
              disabled={importing || totalSelectedChecked === 0}
              theme={theme}
              onPress={onDeselectAll}
            />
          </View>

          <View style={styles.list}>
            {items.map((item, idx) => {
              const expanded = expandedIndex === idx;
              const suggestion = (item.category_suggestion || "").trim();
              const matchedCategory = item.categoryId
                ? (categories.find((c) => c.id === item.categoryId) ?? null)
                : matchCategorySuggestion(suggestion, categories, item.type);
              const lowAmount =
                !Number.isFinite(Number(item.amount)) ||
                Number(item.amount) <= 0 ||
                isLowConfidence(item.confidence, "amount");
              const lowDate = isLowConfidence(item.confidence, "date");
              const lowMerchant = isLowConfidence(item.confidence, "merchant");
              const lowAny = lowAmount || lowDate || lowMerchant;
              const rowSourceLabel = formatSourceAppLabel(
                item.source_app || analysis.source_app,
              );
              const tip = isTipItem(item);
              const itemCountText =
                item.item_count && item.item_count > 0
                  ? t.lineItemsCountTemplate.replace(
                      "{n}",
                      String(item.item_count),
                    )
                  : "";
              const statusBadge =
                item.importStatus === "imported"
                  ? item.importError === t.queuedOfflineStatus
                    ? { label: t.queuedOfflineStatus, color: theme.warning }
                    : { label: t.importedStatus, color: theme.income }
                  : item.importStatus === "duplicate"
                    ? { label: t.alreadyImportedStatus, color: theme.textMuted }
                    : item.importStatus === "failed"
                      ? { label: t.failedStatus, color: theme.expense }
                      : null;

              return (
                <AppCard
                  key={item.id}
                  theme={theme}
                  style={[
                    styles.itemCard,
                    {
                      borderColor: lowAny ? theme.warning : theme.border,
                      opacity: item.selected ? 1 : 0.72,
                    },
                  ]}
                >
                  <View style={styles.itemTopRow}>
                    <AppButton
                      label=""
                      accessibilityRole="checkbox"
                      accessibilityLabel={`${item.merchant} ${formatCurrency(item.amount, item.currency)}`}
                      accessibilityState={{ checked: item.selected }}
                      icon={item.selected ? "check-square" : "square"}
                      variant="ghost"
                      size="sm"
                      disabled={importing}
                      theme={theme}
                      style={styles.checkboxBtn}
                      onPress={() => onToggleItem(idx)}
                    />
                    <View style={styles.itemMain}>
                      <View style={styles.merchantLine}>
                        <Text
                          numberOfLines={2}
                          accessibilityLabel={
                            lowMerchant
                              ? `${item.merchant} — ${t.slipNeedsCheckA11y}`
                              : item.merchant
                          }
                          style={[styles.merchantText, { color: theme.text }]}
                        >
                          {item.merchant}
                        </Text>
                        <Text
                          accessibilityLabel={
                            lowAmount
                              ? `${formatCurrency(item.amount, item.currency)} — ${t.slipNeedsCheckA11y}`
                              : formatCurrency(item.amount, item.currency)
                          }
                          style={[
                            styles.amountText,
                            {
                              color:
                                item.type === "income"
                                  ? theme.income
                                  : theme.expense,
                              fontVariant: ["tabular-nums"],
                            },
                          ]}
                        >
                          {formatCurrency(item.amount, item.currency)}
                        </Text>
                      </View>
                      <View style={styles.metaLine}>
                        <Text
                          accessibilityLabel={
                            lowDate
                              ? `${item.date} — ${t.slipNeedsCheckA11y}`
                              : item.date
                          }
                          style={[
                            styles.dateText,
                            {
                              color: lowDate
                                ? theme.warning
                                : theme.textSecondary,
                              fontVariant: ["tabular-nums"],
                            },
                          ]}
                        >
                          {item.date}
                          {itemCountText ? ` · ${itemCountText}` : ""}
                        </Text>
                        {lowAny ? (
                          <Text
                            style={[styles.checkTag, { color: theme.warning }]}
                          >
                            {t.checkThis}
                          </Text>
                        ) : null}
                      </View>

                      <View style={styles.tagRow}>
                        <View
                          style={[
                            styles.miniBadge,
                            { backgroundColor: theme.actionSoft },
                          ]}
                        >
                          <Text
                            style={[
                              styles.miniBadgeText,
                              { color: theme.actionInk },
                            ]}
                          >
                            {rowSourceLabel}
                          </Text>
                        </View>
                        {tip ? (
                          <View
                            style={[
                              styles.miniBadge,
                              { backgroundColor: theme.surface },
                            ]}
                          >
                            <Text
                              style={[
                                styles.miniBadgeText,
                                { color: theme.textSecondary },
                              ]}
                            >
                              {t.tipTag}
                            </Text>
                          </View>
                        ) : null}
                        {item.is_group_order ? (
                          <View
                            style={[
                              styles.miniBadge,
                              { backgroundColor: theme.surface },
                            ]}
                          >
                            <Text
                              style={[
                                styles.miniBadgeText,
                                { color: theme.textSecondary },
                              ]}
                            >
                              {t.groupOrderTag}
                            </Text>
                          </View>
                        ) : null}
                        {statusBadge ? (
                          <View
                            style={[
                              styles.miniBadge,
                              {
                                backgroundColor: theme.surface,
                                borderColor: statusBadge.color,
                                borderWidth: 1,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.miniBadgeText,
                                { color: statusBadge.color },
                              ]}
                            >
                              {statusBadge.label}
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      {item.importStatus === "failed" && item.importError ? (
                        <Text
                          style={[styles.errorText, { color: theme.expense }]}
                        >
                          {item.importError}
                        </Text>
                      ) : null}

                      <View style={styles.categoryRow}>
                        {matchedCategory ? (
                          <AppChip
                            label={matchedCategory.name}
                            active={item.categoryId === matchedCategory.id}
                            theme={theme}
                            onPress={() =>
                              onEditItem(idx, {
                                categoryId:
                                  item.categoryId === matchedCategory.id
                                    ? undefined
                                    : matchedCategory.id,
                              })
                            }
                          />
                        ) : suggestion && onCreateCategory ? (
                          <AppButton
                            label={t.createCategoryTemplate.replace(
                              "{name}",
                              suggestion,
                            )}
                            variant="soft"
                            size="sm"
                            icon="plus"
                            loading={creatingForIndex === idx}
                            theme={theme}
                            onPress={() =>
                              void handleCreateCategory(
                                idx,
                                suggestion,
                                item.type,
                              )
                            }
                          />
                        ) : suggestion ? (
                          <AppChip
                            label={suggestion}
                            active={false}
                            theme={theme}
                            onPress={() => {}}
                          />
                        ) : null}
                        <AppButton
                          label={t.edit}
                          variant="ghost"
                          size="sm"
                          icon={expanded ? "chevron-up" : "edit-2"}
                          disabled={importing}
                          theme={theme}
                          onPress={() =>
                            setExpandedIndex((prev) =>
                              prev === idx ? null : idx,
                            )
                          }
                        />
                      </View>

                      {tripMode && acceptedMembers.length > 0 ? (
                        <View style={styles.paidByBlock}>
                          <Text
                            style={[
                              styles.paidByLabel,
                              { color: theme.textSecondary },
                            ]}
                          >
                            {t.paidByLabel}
                          </Text>
                          <View style={styles.chipWrap}>
                            {acceptedMembers.map((m) => (
                              <AppChip
                                key={m.id}
                                label={
                                  m.display_name || m.invited_email || m.user_id
                                }
                                active={
                                  (item.paidByUserId || recorderUserId) ===
                                  m.user_id
                                }
                                theme={theme}
                                onPress={() =>
                                  onEditItem(idx, { paidByUserId: m.user_id })
                                }
                              />
                            ))}
                          </View>
                        </View>
                      ) : null}

                      {expanded ? (
                        <View
                          style={[
                            styles.editorBox,
                            { borderTopColor: theme.border },
                          ]}
                        >
                          <View style={styles.chipWrap}>
                            <AppChip
                              label={t.expense}
                              active={item.type === "expense"}
                              theme={theme}
                              onPress={() =>
                                onEditItem(idx, { type: "expense" })
                              }
                            />
                            <AppChip
                              label={t.income}
                              active={item.type === "income"}
                              theme={theme}
                              onPress={() =>
                                onEditItem(idx, { type: "income" })
                              }
                            />
                          </View>
                          <TextInput
                            accessibilityLabel={`${t.amountLabel} — ${item.merchant}`}
                            value={String(item.amount || "")}
                            onChangeText={(txt) =>
                              onEditItem(idx, {
                                amount: Number(txt) || 0,
                              })
                            }
                            keyboardType="decimal-pad"
                            placeholder={t.amountPlaceholder}
                            placeholderTextColor={theme.textMuted}
                            style={[
                              styles.input,
                              {
                                color: theme.text,
                                backgroundColor: theme.surface,
                                borderColor: lowAmount
                                  ? theme.warning
                                  : theme.border,
                                fontVariant: ["tabular-nums"],
                              },
                            ]}
                          />
                          <RowDateEditor
                            date={item.date}
                            onChangeDate={(nextDate) =>
                              onEditItem(idx, { date: nextDate })
                            }
                            theme={theme}
                            t={t}
                          />
                          <TextInput
                            accessibilityLabel={`${t.noteLabel} — ${item.merchant}`}
                            value={item.note}
                            onChangeText={(txt) =>
                              onEditItem(idx, { note: txt })
                            }
                            placeholder={t.notePlaceholder}
                            placeholderTextColor={theme.textMuted}
                            style={[
                              styles.input,
                              {
                                color: theme.text,
                                backgroundColor: theme.surface,
                                borderColor: theme.border,
                              },
                            ]}
                          />
                        </View>
                      ) : null}
                    </View>
                  </View>
                </AppCard>
              );
            })}
          </View>

          <Text style={[styles.transparencyText, { color: theme.textMuted }]}>
            {analyzedByFooter}
          </Text>
        </View>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: 10 },
  headerCard: { gap: 6 },
  headerBadges: { flexDirection: "row", alignItems: "center", gap: 8 },
  sourceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  sourceBadgeText: { fontSize: 11, fontWeight: "700" },
  cachedTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  cachedTagText: { fontSize: 10, fontWeight: "700" },
  summaryText: { fontSize: 16, fontWeight: "800" },
  dateRangeText: { fontSize: 12, fontWeight: "600" },
  hintText: { fontSize: 11, lineHeight: 15 },
  resultBanner: { borderWidth: 1 },
  resultBannerText: { fontSize: 13, fontWeight: "700" },
  warningsCard: { gap: 4, borderWidth: 1 },
  warningHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  warningTitle: { fontSize: 12, fontWeight: "700" },
  warningItem: { fontSize: 12 },
  selectRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  list: { gap: 10 },
  itemCard: { borderWidth: 1 },
  itemTopRow: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  checkboxBtn: { minWidth: 36, minHeight: 36, paddingHorizontal: 4 },
  itemMain: { flex: 1, minWidth: 0, gap: 6 },
  merchantLine: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  merchantText: { flex: 1, fontSize: 14, fontWeight: "700" },
  amountText: { fontSize: 16, fontWeight: "800" },
  metaLine: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  dateText: { fontSize: 12, fontWeight: "600" },
  checkTag: { fontSize: 11, fontWeight: "700" },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  miniBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  miniBadgeText: { fontSize: 10, fontWeight: "700" },
  errorText: { fontSize: 11, fontWeight: "600" },
  categoryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  paidByBlock: { gap: 4 },
  paidByLabel: { fontSize: 11, fontWeight: "600" },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  editorBox: { borderTopWidth: 1, paddingTop: 10, gap: 8 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
  },
  transparencyText: { fontSize: 11, textAlign: "center" },
  footerActions: { gap: 8 },
  secondaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
