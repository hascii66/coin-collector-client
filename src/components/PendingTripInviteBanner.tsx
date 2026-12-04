import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import type { Translations } from "../utils/i18n";
import { pressFeedback, type ThemePalette } from "../utils/theme";

interface PendingTripInviteBannerProps {
  count: number;
  theme: ThemePalette;
  t: Translations;
  onPress: () => void;
}

export function PendingTripInviteBanner({
  count,
  theme,
  t,
  onPress,
}: PendingTripInviteBannerProps) {
  if (count <= 0) return null;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.banner,
        { backgroundColor: theme.actionSoft, borderColor: theme.actionInk },
        pressFeedback(pressed),
      ]}
    >
      <View style={styles.left}>
        <Feather name="mail" size={15} color={theme.actionInk} />
        <Text
          numberOfLines={1}
          style={[styles.text, { color: theme.actionInk }]}
        >
          {count} {t.pendingInvitesBanner}
        </Text>
      </View>
      <Text style={[styles.cta, { color: theme.actionInk }]}>
        {t.pendingRecurringAction}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    borderBottomWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
    width: "100%",
    flexShrink: 0,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  text: { fontSize: 12, fontWeight: "700", flex: 1 },
  cta: { fontSize: 12, fontWeight: "800" },
});
