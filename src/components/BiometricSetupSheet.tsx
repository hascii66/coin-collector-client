import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { BottomSheet } from "./BottomSheet";
import { AppButton } from "./common";
import type { BiometricKind } from "../types/lock";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";

interface BiometricSetupSheetProps {
  visible: boolean;
  biometricAvailable: boolean;
  biometricKind: BiometricKind;
  theme: ThemePalette;
  t: Translations;
  onClose: () => void;
  onAuthenticateAndEnable: () => Promise<boolean>;
}

export function BiometricSetupSheet({
  visible,
  biometricAvailable,
  biometricKind,
  theme,
  t,
  onClose,
  onAuthenticateAndEnable,
}: BiometricSetupSheetProps) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleEnable = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const ok = await onAuthenticateAndEnable();
      if (ok) onClose();
      else setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const actionLabel = biometricKind === "face" ? t.useFaceId : t.useFingerprint;

  return (
    <BottomSheet
      visible={visible}
      title={t.enableBiometricUnlock}
      closeLabel={t.cancel}
      theme={theme}
      onClose={onClose}
      footer={
        <View style={styles.footerRow}>
          <AppButton
            label={t.cancel}
            variant="ghost"
            disabled={busy}
            theme={theme}
            onPress={onClose}
          />
          {biometricAvailable && (
            <AppButton
              label={actionLabel}
              icon="shield"
              loading={busy}
              theme={theme}
              onPress={() => void handleEnable()}
            />
          )}
        </View>
      }
    >
      <View style={styles.body}>
        <View
          style={[
            styles.iconWell,
            { backgroundColor: theme.actionSoft, borderColor: theme.border },
          ]}
        >
          <Feather name="shield" size={28} color={theme.actionInk} />
        </View>
        {!biometricAvailable ? (
          <Text style={[styles.warnText, { color: theme.expense }]}>
            {t.biometricNotAvailable}
          </Text>
        ) : (
          <Text style={[styles.bodyText, { color: theme.textSecondary }]}>
            {t.enableBiometricUnlock}
          </Text>
        )}
        {failed && biometricAvailable && (
          <Text style={[styles.warnText, { color: theme.expense }]}>
            {t.biometricNotAvailable}
          </Text>
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: "center", gap: 12, paddingVertical: 8 },
  iconWell: {
    width: 60,
    height: 60,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  bodyText: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  warnText: { fontSize: 13, fontWeight: "600", textAlign: "center" },
  footerRow: { flexDirection: "row", justifyContent: "flex-end", gap: 8 },
});
