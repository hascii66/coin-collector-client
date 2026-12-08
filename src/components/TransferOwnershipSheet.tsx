import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { BottomSheet } from "./BottomSheet";
import { AppButton, AppChip } from "./common";
import type { TripMember } from "../types/trip";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";

interface TransferOwnershipSheetProps {
  visible: boolean;
  members: TripMember[];
  currentOwnerUserId: string;
  busy: boolean;
  error: string | null;
  theme: ThemePalette;
  t: Translations;
  onClose: () => void;
  onConfirmTransfer: (newOwnerUserId: string) => Promise<boolean>;
}

export function TransferOwnershipSheet({
  visible,
  members,
  currentOwnerUserId,
  busy,
  error,
  theme,
  t,
  onClose,
  onConfirmTransfer,
}: TransferOwnershipSheetProps) {
  const candidates = members.filter(
    (m): m is TripMember & { user_id: string } =>
      m.status === "accepted" &&
      !m.left_at &&
      Boolean(m.user_id) &&
      m.user_id !== currentOwnerUserId,
  );
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [stepConfirm, setStepConfirm] = useState(false);

  useEffect(() => {
    if (visible) {
      setSelectedUserId(candidates[0]?.user_id ?? "");
      setStepConfirm(false);
    }
  }, [visible]);

  const selectedMember = candidates.find((m) => m.user_id === selectedUserId);

  const handleConfirm = async () => {
    if (!selectedUserId) return;
    const ok = await onConfirmTransfer(selectedUserId);
    if (ok) {
      onClose();
    }
  };

  return (
    <BottomSheet
      visible={visible}
      title={t.transferOwnership}
      closeLabel={t.cancel}
      theme={theme}
      onClose={onClose}
      footer={
        candidates.length > 0 ? (
          stepConfirm ? (
            <View style={styles.footerRow}>
              <AppButton
                label={t.cancel}
                variant="outline"
                theme={theme}
                disabled={busy}
                onPress={() => setStepConfirm(false)}
                style={styles.footerBtn}
              />
              <AppButton
                label={t.confirmTransfer}
                variant="primary"
                loading={busy}
                disabled={!selectedUserId}
                theme={theme}
                onPress={() => void handleConfirm()}
                style={styles.footerBtn}
              />
            </View>
          ) : (
            <AppButton
              label={t.transferOwnership}
              variant="primary"
              fullWidth
              disabled={!selectedUserId || busy}
              theme={theme}
              onPress={() => setStepConfirm(true)}
            />
          )
        ) : undefined
      }
    >
      <View style={styles.content}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          {t.newOwnerLabel}
        </Text>

        {candidates.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>
            {t.acceptedMembers}: 0
          </Text>
        ) : (
          <View style={styles.chipWrap}>
            {candidates.map((member) => {
              const name =
                member.display_name || member.invited_email || member.user_id;
              return (
                <AppChip
                  key={member.id}
                  label={name}
                  active={selectedUserId === member.user_id}
                  disabled={busy || stepConfirm}
                  theme={theme}
                  onPress={() => setSelectedUserId(member.user_id)}
                />
              );
            })}
          </View>
        )}

        {stepConfirm && selectedMember && (
          <View
            style={[
              styles.confirmBox,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <Text style={[styles.confirmText, { color: theme.text }]}>
              {t.confirmTransfer}:{" "}
              {selectedMember.display_name ||
                selectedMember.invited_email ||
                selectedMember.user_id}
            </Text>
          </View>
        )}

        {error && (
          <Text style={[styles.errorText, { color: theme.expense }]}>
            {error}
          </Text>
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
  },
  confirmBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  confirmText: {
    fontSize: 13,
    fontWeight: "600",
  },
  errorText: {
    fontSize: 12,
    fontWeight: "600",
  },
  footerRow: {
    flexDirection: "row",
    gap: 10,
  },
  footerBtn: {
    flex: 1,
  },
});
