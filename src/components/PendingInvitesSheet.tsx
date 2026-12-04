import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BottomSheet } from "./BottomSheet";
import type { PendingTripInviteItem } from "../types/trip";
import { formatShortDate, type Translations } from "../utils/i18n";
import type { AppLanguage } from "../types/settings";
import type { ThemePalette } from "../utils/theme";

interface PendingInvitesSheetProps {
  visible: boolean;
  invites: PendingTripInviteItem[];
  lang: AppLanguage;
  theme: ThemePalette;
  t: Translations;
  onClose: () => void;
  onAccept: (tripId: string, memberId: string) => Promise<boolean>;
  onDecline: (tripId: string, memberId: string) => Promise<boolean>;
}

export function PendingInvitesSheet({
  visible,
  invites,
  lang,
  theme,
  t,
  onClose,
  onAccept,
  onDecline,
}: PendingInvitesSheetProps) {
  return (
    <BottomSheet
      visible={visible}
      title={t.pendingInvites}
      closeLabel={t.done}
      theme={theme}
      onClose={onClose}
    >
      {invites.length === 0 ? (
        <Text style={[styles.empty, { color: theme.textMuted }]}>
          {t.noTripsTitle}
        </Text>
      ) : (
        <View style={styles.list}>
          {invites.map((inv) => (
            <View
              key={inv.member.id}
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <View style={styles.info}>
                <Text style={[styles.title, { color: theme.text }]}>
                  {inv.trip_name}
                </Text>
                <Text style={[styles.sub, { color: theme.textSecondary }]}>
                  {formatShortDate(inv.start_date, lang)} · {inv.base_currency}
                </Text>
              </View>
              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void onAccept(inv.trip_id, inv.member.id)}
                  style={[styles.btn, { backgroundColor: theme.action }]}
                >
                  <Text style={[styles.btnText, { color: theme.actionText }]}>
                    {t.acceptBtn}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void onDecline(inv.trip_id, inv.member.id)}
                  style={[
                    styles.btn,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.border,
                      borderWidth: 1,
                    },
                  ]}
                >
                  <Text
                    style={[styles.btnText, { color: theme.textSecondary }]}
                  >
                    {t.declineBtn}
                  </Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  empty: { textAlign: "center", paddingVertical: 20, fontSize: 14 },
  list: { gap: 10 },
  card: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 10 },
  info: { gap: 2 },
  title: { fontSize: 15, fontWeight: "700" },
  sub: { fontSize: 12 },
  actions: { flexDirection: "row", gap: 8 },
  btn: { flex: 1, borderRadius: 10, paddingVertical: 9, alignItems: "center" },
  btnText: { fontSize: 13, fontWeight: "800" },
});
