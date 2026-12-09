import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { BottomSheet } from "./BottomSheet";
import { AppButton } from "./common";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";

interface ForgotPinSheetProps {
  visible: boolean;
  theme: ThemePalette;
  t: Translations;
  onClose: () => void;
  onConfirmSignOut: () => Promise<void>;
}

export function ForgotPinSheet({
  visible,
  theme,
  t,
  onClose,
  onConfirmSignOut,
}: ForgotPinSheetProps) {
  const [signingOut, setSigningOut] = React.useState(false);

  const handleConfirm = async () => {
    setSigningOut(true);
    try {
      await onConfirmSignOut();
      onClose();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <BottomSheet
      visible={visible}
      title={t.signOutToResetPin}
      closeLabel={t.cancel}
      theme={theme}
      onClose={onClose}
      footer={
        <View style={styles.footerRow}>
          <AppButton
            label={t.cancel}
            variant="outline"
            disabled={signingOut}
            theme={theme}
            onPress={onClose}
            style={styles.footerBtn}
          />
          <AppButton
            label={t.signOut}
            icon="log-out"
            variant="danger"
            loading={signingOut}
            theme={theme}
            onPress={() => void handleConfirm()}
            style={styles.footerBtn}
          />
        </View>
      }
    >
      <View
        style={[
          styles.noticeBox,
          { backgroundColor: theme.warningBg, borderColor: theme.border },
        ]}
      >
        <Feather name="alert-triangle" size={18} color={theme.warningText} />
        <Text style={[styles.noticeText, { color: theme.warningText }]}>
          {t.signOutResetPinBody}
        </Text>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  noticeBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  noticeText: { flex: 1, fontSize: 13, fontWeight: "600", lineHeight: 19 },
  footerRow: { flexDirection: "row", gap: 10 },
  footerBtn: { flex: 1 },
});
