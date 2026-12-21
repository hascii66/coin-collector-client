import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { BottomSheet } from "./BottomSheet";
import { CategoryIcon } from "./CategoryIcon";
import {
  categoryTintPair,
  resolveCategoryColor,
} from "../utils/categoryColors";
import {
  formatCurrency,
  formatTransactionAmount,
  isForeignCurrencyTx,
} from "../utils/format";
import { formatShortDate, type Translations } from "../utils/i18n";
import {
  useScreenshotGroupDetail,
  type ScreenshotGroupDetailState,
} from "../hooks/useScreenshotGroups";
import { formatSourceAppLabel } from "../types/slip";
import type { AppLanguage } from "../types/settings";
import type { TransactionDTO } from "../types/transaction";
import type { ThemePalette } from "../utils/theme";

interface TransactionDetailPanelProps {
  transaction: TransactionDTO | null;
  categoryIcon?: string;
  categoryColor?: string;
  currency: string;
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
  isDesktop: boolean;
  linkedTripName?: string | null;
  groupDetailOverride?: ScreenshotGroupDetailState;
  onOpenTrip?: () => void;
  onClose: () => void;
  onEdit: (tx: TransactionDTO) => void;
  onDelete: (id: string) => Promise<void>;
}

function formatTimestamp(iso: string | undefined, lang: AppLanguage): string {
  if (!iso) return "—";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat(lang === "th" ? "th-TH" : "en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(dt);
  } catch {
    return iso;
  }
}

export function TransactionDetailPanel({
  transaction,
  categoryIcon,
  categoryColor,
  currency,
  lang,
  theme,
  t,
  isDesktop,
  linkedTripName,
  groupDetailOverride,
  onOpenTrip,
  onClose,
  onEdit,
  onDelete,
}: TransactionDetailPanelProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const fetchedGroup = useScreenshotGroupDetail(
    groupDetailOverride ? null : transaction?.screenshot_group_id,
  );
  const groupDetail = groupDetailOverride ?? fetchedGroup;

  useEffect(() => {
    setConfirmingDelete(false);
    setDeleting(false);
  }, [transaction?.id]);

  if (!transaction) return null;

  const isInc = transaction.type === "income";
  const formattedAmt = formatTransactionAmount(transaction, currency, lang);
  const isForeign = isForeignCurrencyTx(transaction, currency);
  const resolvedColor = resolveCategoryColor(
    categoryColor,
    categoryIcon,
    transaction.category,
    transaction.type,
  );
  const tint = categoryTintPair(resolvedColor, theme.mode);

  const handleConfirmDelete = async () => {
    setDeleting(true);
    await onDelete(transaction.id);
    setDeleting(false);
    onClose();
  };

  const body = (
    <View style={styles.bodyWrap}>
      <View style={styles.heroBlock}>
        <View style={[styles.iconCircle, { backgroundColor: tint.bg }]}>
          <CategoryIcon
            icon={categoryIcon}
            categoryName={transaction.category}
            type={transaction.type}
            size={24}
            color={tint.fg}
          />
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
          {formattedAmt.primary}
        </Text>
        {formattedAmt.secondary ? (
          <Text
            style={[
              styles.convertedSub,
              { color: theme.textSecondary, fontVariant: ["tabular-nums"] },
            ]}
          >
            {formattedAmt.secondary}
          </Text>
        ) : null}
        <View
          style={[
            styles.typeBadge,
            { backgroundColor: isInc ? theme.incomeSoft : theme.expenseSoft },
          ]}
        >
          <Text
            style={[
              styles.typeBadgeText,
              { color: isInc ? theme.income : theme.expense },
            ]}
          >
            {isInc ? t.income : t.expense}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.metaCard,
          { backgroundColor: theme.ground, borderColor: theme.border },
        ]}
      >
        <View
          style={[
            styles.metaRow,
            { borderBottomColor: theme.border, borderBottomWidth: 1 },
          ]}
        >
          <Text style={[styles.metaKey, { color: theme.textMuted }]}>
            {t.categoryLabel}
          </Text>
          <Text style={[styles.metaVal, { color: theme.text }]}>
            {transaction.category}
          </Text>
        </View>
        {isForeign && (
          <View
            style={[
              styles.metaRow,
              { borderBottomColor: theme.border, borderBottomWidth: 1 },
            ]}
          >
            <Text style={[styles.metaKey, { color: theme.textMuted }]}>
              {t.exchangeRateLabel}
            </Text>
            <Text
              style={[
                styles.metaVal,
                { color: theme.text, fontVariant: ["tabular-nums"] },
              ]}
            >
              1 {transaction.currency} = {transaction.exchange_rate ?? 1}{" "}
              {currency} (
              {formatCurrency(
                transaction.base_amount ?? transaction.amount,
                currency,
                lang,
              )}
              )
            </Text>
          </View>
        )}
        <View
          style={[
            styles.metaRow,
            { borderBottomColor: theme.border, borderBottomWidth: 1 },
          ]}
        >
          <Text style={[styles.metaKey, { color: theme.textMuted }]}>
            {t.dateLabel}
          </Text>
          <Text
            style={[
              styles.metaVal,
              { color: theme.text, fontVariant: ["tabular-nums"] },
            ]}
          >
            {formatShortDate(transaction.date, lang)} ({transaction.date})
          </Text>
        </View>
        <View
          style={[
            styles.metaRow,
            { borderBottomColor: theme.border, borderBottomWidth: 1 },
          ]}
        >
          <Text style={[styles.metaKey, { color: theme.textMuted }]}>
            {t.noteLabel}
          </Text>
          <Text
            style={[
              styles.metaVal,
              { color: transaction.note ? theme.text : theme.textMuted },
            ]}
          >
            {transaction.note || t.noNote}
          </Text>
        </View>
        <View
          style={[
            styles.metaRow,
            { borderBottomColor: theme.border, borderBottomWidth: 1 },
          ]}
        >
          <Text style={[styles.metaKey, { color: theme.textMuted }]}>
            {t.createdAtLabel}
          </Text>
          <Text style={[styles.metaVal, { color: theme.textSecondary }]}>
            {formatTimestamp(transaction.created_at, lang)}
          </Text>
        </View>
        {transaction.source_app || transaction.screenshot_group_id ? (
          <View
            style={[
              styles.metaRow,
              { borderBottomColor: theme.border, borderBottomWidth: 1 },
            ]}
          >
            <Text style={[styles.metaKey, { color: theme.textMuted }]}>
              {t.sourceAppTemplate.replace(
                "{app}",
                formatSourceAppLabel(transaction.source_app),
              )}
            </Text>
            {transaction.screenshot_group_id ? (
              <Text style={[styles.metaVal, { color: theme.textSecondary }]}>
                {t.fromScreenshotGroup}
              </Text>
            ) : null}
          </View>
        ) : null}
        <View style={styles.metaRow}>
          <Text style={[styles.metaKey, { color: theme.textMuted }]}>
            {t.updatedAtLabel}
          </Text>
          <Text style={[styles.metaVal, { color: theme.textSecondary }]}>
            {formatTimestamp(
              transaction.updated_at ?? transaction.created_at,
              lang,
            )}
          </Text>
        </View>
      </View>

      {transaction.screenshot_group_id &&
      (groupDetail.items.length > 0 || groupDetail.status === "mismatch") ? (
        <View
          style={[
            styles.metaCard,
            {
              backgroundColor: theme.ground,
              borderColor:
                groupDetail.status === "mismatch"
                  ? theme.warning
                  : theme.border,
              padding: 12,
              gap: 8,
            },
          ]}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <Text style={[styles.metaKey, { color: theme.text }]}>
              {t.fromScreenshotGroup}
            </Text>
            {groupDetail.status === "reconciled" ? (
              <Text
                style={{ fontSize: 11, fontWeight: "700", color: theme.income }}
              >
                {`${t.groupReconciled} ✓`}
              </Text>
            ) : groupDetail.status === "mismatch" ? (
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color: theme.warning,
                }}
              >
                {t.groupMismatch}
              </Text>
            ) : null}
          </View>
          {groupDetail.items.map((sib) => (
            <View
              key={sib.id}
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <Text
                numberOfLines={1}
                style={{
                  flex: 1,
                  fontSize: 12,
                  color:
                    sib.id === transaction.id
                      ? theme.text
                      : theme.textSecondary,
                  fontWeight: sib.id === transaction.id ? "700" : "500",
                }}
              >
                {sib.note || sib.category}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "700",
                  color: theme.text,
                  fontVariant: ["tabular-nums"],
                }}
              >
                {formatCurrency(sib.base_amount ?? sib.amount, currency, lang)}
              </Text>
            </View>
          ))}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              borderTopWidth: 1,
              borderTopColor: theme.border,
              paddingTop: 6,
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: "700",
                color: theme.textMuted,
              }}
            >
              {t.groupTotalLabel}
            </Text>
            <Text
              style={{
                fontSize: 12,
                fontWeight: "800",
                color: theme.text,
                fontVariant: ["tabular-nums"],
              }}
            >
              {formatCurrency(groupDetail.totalAmount, currency, lang)}
            </Text>
          </View>
          {groupDetail.status === "mismatch" ? (
            <Text style={{ fontSize: 11, color: theme.warning }}>
              {t.groupMismatchHint}
            </Text>
          ) : null}
        </View>
      ) : null}

      {transaction.trip_transaction_id ? (
        <View
          style={[
            styles.tripBanner,
            { backgroundColor: theme.actionSoft, borderColor: theme.border },
          ]}
        >
          <Pressable
            disabled={!onOpenTrip}
            onPress={() => {
              onClose();
              onOpenTrip?.();
            }}
            style={styles.tripBannerLink}
          >
            <Feather name="map" size={14} color={theme.actionInk} />
            <Text style={[styles.tripBannerText, { color: theme.actionInk }]}>
              {t.partOfTrip}
              {linkedTripName ? `: ${linkedTripName}` : ""}
            </Text>
          </Pressable>
          <Text style={[styles.tripHintText, { color: theme.textSecondary }]}>
            {t.editInTrip}
          </Text>
        </View>
      ) : null}

      {confirmingDelete ? (
        <View
          style={[
            styles.confirmBox,
            { backgroundColor: theme.expenseSoft, borderColor: theme.expense },
          ]}
        >
          <Text style={[styles.confirmTitle, { color: theme.expense }]}>
            {t.confirmDelete}
          </Text>
          <Text style={[styles.confirmBody, { color: theme.textSecondary }]}>
            {t.deleteConfirmBody}
          </Text>
          <View style={styles.confirmActions}>
            <Pressable
              style={[
                styles.secondaryBtn,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
              onPress={() => setConfirmingDelete(false)}
              disabled={deleting}
            >
              <Text style={[styles.secondaryBtnText, { color: theme.text }]}>
                {t.cancel}
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.dangerBtn,
                {
                  backgroundColor: theme.expense,
                  opacity: deleting ? 0.65 : 1,
                },
              ]}
              onPress={() => void handleConfirmDelete()}
              disabled={deleting}
            >
              <Text style={styles.dangerBtnText}>{t.delete}</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.actionRow}>
          {!transaction.trip_transaction_id && (
            <Pressable
              style={[styles.editBtn, { backgroundColor: theme.action }]}
              onPress={() => {
                onClose();
                onEdit(transaction);
              }}
            >
              <Feather name="edit-2" size={15} color={theme.actionText} />
              <Text style={[styles.editBtnText, { color: theme.actionText }]}>
                {t.edit}
              </Text>
            </Pressable>
          )}
          <Pressable
            style={[
              styles.deleteOutlineBtn,
              { backgroundColor: theme.expenseSoft },
            ]}
            onPress={() => setConfirmingDelete(true)}
          >
            <Feather name="trash-2" size={15} color={theme.expense} />
            <Text style={[styles.deleteOutlineText, { color: theme.expense }]}>
              {t.delete}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );

  if (isDesktop) {
    return (
      <View
        style={[
          styles.desktopPanel,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View
          style={[styles.desktopHeader, { borderBottomColor: theme.border }]}
        >
          <Text style={[styles.desktopTitle, { color: theme.text }]}>
            {t.transactionDetail}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.cancel}
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: theme.surface }]}
          >
            <Feather name="x" size={16} color={theme.textSecondary} />
          </Pressable>
        </View>
        <View style={styles.desktopBody}>{body}</View>
      </View>
    );
  }

  return (
    <BottomSheet
      visible={Boolean(transaction)}
      title={t.transactionDetail}
      closeLabel={t.cancel}
      theme={theme}
      onClose={onClose}
    >
      {body}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  desktopPanel: {
    width: 340,
    borderRadius: 16,
    borderWidth: 1,
    alignSelf: "flex-start",
    overflow: "hidden",
  },
  desktopHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  desktopTitle: { fontSize: 16, fontWeight: "800" },
  desktopBody: { padding: 18 },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  bodyWrap: { gap: 16 },
  heroBlock: { alignItems: "center", gap: 8, paddingVertical: 6 },
  iconCircle: {
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  amount: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  convertedSub: { fontSize: 15, fontWeight: "700" },
  typeBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 99 },
  typeBadgeText: { fontSize: 12, fontWeight: "700" },
  metaCard: { borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 12,
  },
  metaKey: { fontSize: 13, fontWeight: "600" },
  metaVal: { fontSize: 13, fontWeight: "700", flex: 1, textAlign: "right" },
  tripBanner: { borderRadius: 12, borderWidth: 1, padding: 12, gap: 4 },
  tripBannerLink: { flexDirection: "row", alignItems: "center", gap: 6 },
  tripBannerText: { fontSize: 13, fontWeight: "700" },
  tripHintText: { fontSize: 12 },
  actionRow: { flexDirection: "row", gap: 10 },
  editBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    minHeight: 46,
  },
  editBtnText: { fontSize: 14, fontWeight: "700" },
  deleteOutlineBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    minHeight: 46,
  },
  deleteOutlineText: { fontSize: 14, fontWeight: "700" },
  confirmBox: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 8 },
  confirmTitle: { fontSize: 15, fontWeight: "800" },
  confirmBody: { fontSize: 13 },
  confirmActions: { flexDirection: "row", gap: 8, marginTop: 4 },
  secondaryBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: { fontSize: 13, fontWeight: "700" },
  dangerBtn: {
    flex: 1,
    borderRadius: 10,
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  dangerBtnText: { fontSize: 13, fontWeight: "700", color: "#FFFFFF" },
});
