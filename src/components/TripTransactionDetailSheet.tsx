import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { BottomSheet } from "./BottomSheet";
import { formatCurrency } from "../utils/format";
import { formatShortDate, type Translations } from "../utils/i18n";
import type { AppLanguage } from "../types/settings";
import type { TripMember, TripTransaction } from "../types/trip";
import { pressFeedback, type ThemePalette } from "../utils/theme";

interface TripTransactionDetailSheetProps {
  transaction: TripTransaction | null;
  tripBaseCurrency: string;
  displayCurrency: string;
  displayAmount: number;
  members: TripMember[];
  currentUserId: string;
  isOwner: boolean;
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
  onClose: () => void;
  onEdit: (tx: TripTransaction) => void;
  onDelete: (txnId: string) => Promise<boolean>;
}

export function TripTransactionDetailSheet({
  transaction,
  tripBaseCurrency,
  displayCurrency,
  displayAmount,
  members,
  currentUserId,
  isOwner,
  lang,
  theme,
  t,
  onClose,
  onEdit,
  onDelete,
}: TripTransactionDetailSheetProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setConfirmingDelete(false);
    setDeleting(false);
  }, [transaction?.id]);

  if (!transaction) return null;

  const isInc = transaction.type === "income";
  const isRecorder = transaction.user_id === currentUserId;
  const canDelete = isRecorder || isOwner;
  const paidByMember = members.find(
    (m) => m.user_id === transaction.paid_by_user_id,
  );
  const paidByName =
    paidByMember?.display_name ||
    paidByMember?.invited_email ||
    t.tripMemberFallback;
  const recorderName = transaction.recorder_name || t.tripMemberFallback;

  const handleDelete = async () => {
    setDeleting(true);
    const ok = await onDelete(transaction.id);
    setDeleting(false);
    if (ok) onClose();
  };

  return (
    <BottomSheet
      visible={Boolean(transaction)}
      title={t.transactionDetail}
      closeLabel={t.cancel}
      theme={theme}
      onClose={onClose}
    >
      <View style={styles.wrap}>
        <View style={styles.hero}>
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
            {formatCurrency(
              transaction.original_amount,
              transaction.currency,
              lang,
            )}
          </Text>
          <Text
            style={[
              styles.subAmt,
              { color: theme.textSecondary, fontVariant: ["tabular-nums"] },
            ]}
          >
            ≈ {formatCurrency(displayAmount, displayCurrency, lang)} ·{" "}
            {t.tripBaseHint}:{" "}
            {formatCurrency(transaction.base_amount, tripBaseCurrency, lang)}
          </Text>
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
              {t.recordedByLabel}
            </Text>
            <Text style={[styles.metaVal, { color: theme.text }]}>
              {recorderName}
            </Text>
          </View>
          <View
            style={[
              styles.metaRow,
              { borderBottomColor: theme.border, borderBottomWidth: 1 },
            ]}
          >
            <Text style={[styles.metaKey, { color: theme.textMuted }]}>
              {t.paidByLabel}
            </Text>
            <Text style={[styles.metaVal, { color: theme.text }]}>
              {paidByName}
            </Text>
          </View>
          <View
            style={[
              styles.metaRow,
              { borderBottomColor: theme.border, borderBottomWidth: 1 },
            ]}
          >
            <Text style={[styles.metaKey, { color: theme.textMuted }]}>
              {t.dateLabel}
            </Text>
            <Text style={[styles.metaVal, { color: theme.text }]}>
              {formatShortDate(transaction.date, lang)} ({transaction.date})
            </Text>
          </View>
          <View style={styles.metaRow}>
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
        </View>

        {confirmingDelete ? (
          <View
            style={[
              styles.confirmBox,
              {
                backgroundColor: theme.expenseSoft,
                borderColor: theme.expense,
              },
            ]}
          >
            <Text style={[styles.confirmTitle, { color: theme.expense }]}>
              {t.confirmDelete}
            </Text>
            <View style={styles.confirmRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setConfirmingDelete(false)}
                disabled={deleting}
                style={({ pressed }) => [
                  styles.secBtn,
                  { backgroundColor: theme.card, borderColor: theme.border },
                  pressFeedback(pressed),
                ]}
              >
                <Text style={[styles.secBtnText, { color: theme.text }]}>
                  {t.cancel}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => void handleDelete()}
                disabled={deleting}
                style={({ pressed }) => [
                  styles.delBtn,
                  {
                    backgroundColor: theme.expense,
                    opacity: deleting ? 0.6 : 1,
                  },
                  !deleting && pressFeedback(pressed),
                ]}
              >
                <Text style={styles.delBtnText}>{t.delete}</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.actions}>
            {isRecorder && (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onClose();
                  onEdit(transaction);
                }}
                style={({ pressed }) => [
                  styles.editBtn,
                  { backgroundColor: theme.action },
                  pressFeedback(pressed),
                ]}
              >
                <Feather name="edit-2" size={15} color={theme.actionText} />
                <Text style={[styles.editBtnText, { color: theme.actionText }]}>
                  {t.edit}
                </Text>
              </Pressable>
            )}
            {canDelete && (
              <Pressable
                accessibilityRole="button"
                onPress={() => setConfirmingDelete(true)}
                style={({ pressed }) => [
                  styles.delOutBtn,
                  { backgroundColor: theme.expenseSoft },
                  pressFeedback(pressed),
                ]}
              >
                <Feather name="trash-2" size={15} color={theme.expense} />
                <Text style={[styles.delOutText, { color: theme.expense }]}>
                  {t.delete}
                </Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  hero: { alignItems: "center", gap: 4 },
  amount: { fontSize: 28, fontWeight: "800" },
  subAmt: { fontSize: 12, fontWeight: "600" },
  metaCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 12,
    gap: 10,
  },
  metaKey: { fontSize: 12, fontWeight: "700" },
  metaVal: {
    fontSize: 13,
    fontWeight: "600",
    flexShrink: 1,
    textAlign: "right",
  },
  actions: { flexDirection: "row", gap: 10 },
  editBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 12,
    paddingVertical: 12,
  },
  editBtnText: { fontSize: 14, fontWeight: "800" },
  delOutBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 12,
    paddingVertical: 12,
  },
  delOutText: { fontSize: 14, fontWeight: "800" },
  confirmBox: { borderRadius: 12, borderWidth: 1, padding: 12, gap: 10 },
  confirmTitle: { fontSize: 14, fontWeight: "700" },
  confirmRow: { flexDirection: "row", gap: 8 },
  secBtn: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 10,
    alignItems: "center",
  },
  secBtnText: { fontSize: 13, fontWeight: "700" },
  delBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  delBtnText: { fontSize: 13, fontWeight: "800", color: "#FFFFFF" },
});
