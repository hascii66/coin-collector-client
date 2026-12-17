import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";
import { BottomSheet } from "./BottomSheet";
import { AppButton, AppCard } from "./common";

interface SlipConsentSheetProps {
  visible: boolean;
  theme: ThemePalette;
  t: Translations;
  onAccept: () => void;
  onDecline: () => void;
  onLearnMore: () => void;
  onClose: () => void;
}

export function SlipConsentSheet({
  visible,
  theme,
  t,
  onAccept,
  onDecline,
  onLearnMore,
  onClose,
}: SlipConsentSheetProps) {
  const points = [
    t.slipConsentPoint1,
    t.slipConsentPoint2,
    t.slipConsentPoint3,
    t.slipConsentPoint4,
  ];

  return (
    <BottomSheet
      visible={visible}
      title={t.slipConsentTitle}
      closeLabel={t.cancel}
      theme={theme}
      onClose={onClose}
    >
      <AppCard theme={theme} style={styles.noticeCard}>
        {points.map((point, idx) => (
          <View key={idx} style={styles.bulletRow}>
            <Feather
              name={idx === 1 ? "alert-circle" : "info"}
              size={15}
              color={idx === 1 ? theme.warning : theme.actionInk}
              style={styles.bulletIcon}
            />
            <Text style={[styles.pointText, { color: theme.text }]}>
              {point}
            </Text>
          </View>
        ))}
        <View style={styles.learnMoreRow}>
          <AppButton
            label={t.learnMore}
            variant="ghost"
            size="sm"
            icon="external-link"
            theme={theme}
            onPress={onLearnMore}
          />
        </View>
      </AppCard>

      <View style={styles.actions}>
        <AppButton
          label={t.slipConsentAccept}
          variant="primary"
          size="lg"
          fullWidth
          theme={theme}
          onPress={onAccept}
        />
        <AppButton
          label={t.slipConsentDecline}
          variant="outline"
          size="lg"
          fullWidth
          theme={theme}
          onPress={onDecline}
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  noticeCard: {
    gap: 10,
    marginBottom: 16,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  bulletIcon: {
    marginTop: 2,
  },
  pointText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 21,
  },
  learnMoreRow: {
    flexDirection: "row",
    justifyContent: "flex-start",
    marginTop: 2,
  },
  actions: {
    gap: 10,
  },
});
