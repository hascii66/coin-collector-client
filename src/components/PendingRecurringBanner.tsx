import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";

interface PendingRecurringBannerProps {
  count: number;
  theme: ThemePalette;
  t: Translations;
  onPress: () => void;
}

export function PendingRecurringBanner({
  count,
  theme,
  t,
  onPress,
}: PendingRecurringBannerProps) {
  if (count <= 0) return null;

  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: theme.warningBg, borderColor: theme.warning },
      ]}
    >
      <View style={styles.left}>
        <Feather name="clock" size={16} color={theme.warningText} />
        <Text style={[styles.text, { color: theme.warningText }]}>
          {count} {t.pendingRecurringTitle}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={[
          styles.btn,
          { backgroundColor: theme.card, borderColor: theme.warning },
        ]}
      >
        <Text style={[styles.btnText, { color: theme.warningText }]}>
          {t.pendingRecurringAction}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  text: { fontSize: 13, fontWeight: "700", flex: 1 },
  btn: {
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  btnText: { fontSize: 12, fontWeight: "800" },
});
