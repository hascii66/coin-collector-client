import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { BottomSheet } from "./BottomSheet";
import type { TripMembersViewModel } from "../hooks/useTripMembers";
import type { TripMember } from "../types/trip";
import type { Translations } from "../utils/i18n";
import { pressFeedback, type ThemePalette } from "../utils/theme";

interface InviteMemberSheetProps {
  visible: boolean;
  isOwner: boolean;
  members: TripMember[];
  vm: TripMembersViewModel;
  theme: ThemePalette;
  t: Translations;
  onClose: () => void;
}

export function InviteMemberSheet({
  visible,
  isOwner,
  members,
  vm,
  theme,
  t,
  onClose,
}: InviteMemberSheetProps) {
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const pending = members.filter((m) => m.status === "pending");
  const accepted = members.filter((m) => m.status === "accepted");

  const handleInvite = async (targetEmail: string) => {
    const clean = targetEmail.trim().toLowerCase();
    if (!clean || !clean.includes("@")) return;
    setNotice(null);
    const res = await vm.invite(clean);
    if (res) {
      setEmail("");
      setNotice(res.created ? t.sendInvite : t.resendInvite);
    }
  };

  return (
    <BottomSheet
      visible={visible}
      title={t.inviteMember}
      closeLabel={t.done}
      theme={theme}
      onClose={onClose}
    >
      <View style={styles.wrap}>
        {vm.error ? (
          <View style={[styles.errBox, { backgroundColor: theme.expenseSoft }]}>
            <Text style={[styles.errText, { color: theme.expense }]}>
              {vm.error}
            </Text>
          </View>
        ) : null}

        {isOwner && (
          <View style={styles.inputRow}>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.ground,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
              placeholder={t.inviteEmailPlaceholder}
              placeholderTextColor={theme.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
            <Pressable
              accessibilityRole="button"
              disabled={vm.busy}
              onPress={() => void handleInvite(email)}
              style={({ pressed }) => [
                styles.sendBtn,
                { backgroundColor: theme.action, opacity: vm.busy ? 0.6 : 1 },
                !vm.busy && pressFeedback(pressed),
              ]}
            >
              <Text style={[styles.sendText, { color: theme.actionText }]}>
                {t.sendInvite}
              </Text>
            </Pressable>
          </View>
        )}

        {notice ? (
          <Text style={[styles.notice, { color: theme.actionInk }]}>
            {notice}
          </Text>
        ) : null}

        {pending.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
              {t.pendingInvites} ({pending.length})
            </Text>
            {pending.map((m) => (
              <View
                key={m.id}
                style={[
                  styles.row,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <View style={styles.rowInfo}>
                  <Text style={[styles.rowName, { color: theme.text }]}>
                    {m.display_name || m.invited_email || m.user_id}
                  </Text>
                  <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                    {t.pendingBadge}
                  </Text>
                </View>
                {isOwner && (
                  <View style={styles.rowActions}>
                    {m.invited_email ? (
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => void handleInvite(m.invited_email!)}
                        style={({ pressed }) => [
                          styles.pill,
                          {
                            borderColor: theme.border,
                            backgroundColor: theme.card,
                          },
                          pressFeedback(pressed),
                        ]}
                      >
                        <Text
                          style={[styles.pillText, { color: theme.actionInk }]}
                        >
                          {t.resendInvite}
                        </Text>
                      </Pressable>
                    ) : null}
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => void vm.remove(m.id)}
                      style={({ pressed }) => [
                        styles.pill,
                        {
                          borderColor: theme.expense,
                          backgroundColor: theme.expenseSoft,
                        },
                        pressFeedback(pressed),
                      ]}
                    >
                      <Text style={[styles.pillText, { color: theme.expense }]}>
                        {t.revokeInvite}
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
            {t.acceptedMembers} ({accepted.length})
          </Text>
          {accepted.map((m) => (
            <View
              key={m.id}
              style={[
                styles.row,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <View
                style={[styles.avatar, { backgroundColor: theme.actionSoft }]}
              >
                <Feather name="user" size={14} color={theme.actionInk} />
              </View>
              <View style={styles.rowInfo}>
                <Text style={[styles.rowName, { color: theme.text }]}>
                  {m.display_name || m.invited_email || m.user_id}
                </Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  {m.role === "owner" ? t.ownerBadge : t.acceptedMembers}
                </Text>
              </View>
              {isOwner && m.role !== "owner" && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void vm.remove(m.id)}
                  style={({ pressed }) => [
                    styles.pill,
                    {
                      borderColor: theme.expense,
                      backgroundColor: theme.expenseSoft,
                    },
                    pressFeedback(pressed),
                  ]}
                >
                  <Text style={[styles.pillText, { color: theme.expense }]}>
                    {t.removeMember}
                  </Text>
                </Pressable>
              )}
            </View>
          ))}
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  errBox: { borderRadius: 10, padding: 10 },
  errText: { fontSize: 12, fontWeight: "600" },
  inputRow: { flexDirection: "row", gap: 8 },
  input: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    borderRadius: 11,
    paddingHorizontal: 14,
    justifyContent: "center",
  },
  sendText: { fontSize: 13, fontWeight: "800" },
  notice: { fontSize: 12, fontWeight: "700" },
  section: { gap: 8 },
  sectionTitle: { fontSize: 12, fontWeight: "700", textTransform: "uppercase" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  rowInfo: { flex: 1, minWidth: 0 },
  rowName: { fontSize: 14, fontWeight: "700" },
  rowSub: { fontSize: 11, fontWeight: "600" },
  rowActions: { flexDirection: "row", gap: 6 },
  pill: {
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pillText: { fontSize: 11, fontWeight: "700" },
});
