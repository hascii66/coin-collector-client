import React from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";
import { BottomSheet } from "./BottomSheet";
import { AppButton, AppCard } from "./common";

const GOOGLE_GENAI_TERMS_URL = "https://ai.google.dev/gemini-api/terms";

interface SlipPrivacyNoticeSheetProps {
  visible: boolean;
  theme: ThemePalette;
  t: Translations;
  onClose: () => void;
}

export function SlipPrivacyNoticeSheet({
  visible,
  theme,
  t,
  onClose,
}: SlipPrivacyNoticeSheetProps) {
  const paragraphs = [
    t.slipConsentPoint1,
    t.slipConsentPoint2,
    t.slipConsentPoint3,
    t.slipConsentPoint4,
    t.slipPrivacySettingsHint,
  ];

  return (
    <BottomSheet
      visible={visible}
      title={t.slipPrivacyTitle}
      closeLabel={t.cancel}
      theme={theme}
      onClose={onClose}
    >
      <AppCard theme={theme} style={styles.card}>
        {paragraphs.map((p, idx) => (
          <View key={idx} style={styles.row}>
            <Feather
              name="shield"
              size={14}
              color={theme.actionInk}
              style={styles.icon}
            />
            <Text style={[styles.text, { color: theme.text }]}>{p}</Text>
          </View>
        ))}
      </AppCard>

      <View style={styles.footerActions}>
        <AppButton
          label={t.slipGoogleTermsLabel}
          variant="outline"
          icon="external-link"
          fullWidth
          theme={theme}
          onPress={() => {
            void Linking.openURL(GOOGLE_GENAI_TERMS_URL);
          }}
        />
        <AppButton
          label={t.cancel}
          variant="ghost"
          fullWidth
          theme={theme}
          onPress={onClose}
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    marginBottom: 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  icon: {
    marginTop: 2,
  },
  text: {
    flex: 1,
    fontSize: 13,
    lineHeight: 21,
  },
  footerActions: {
    gap: 8,
  },
});
