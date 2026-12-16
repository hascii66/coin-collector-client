import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { BottomSheet } from "./BottomSheet";
import { AppButton } from "./common";
import { PIN_LENGTH, isValidPinFormat } from "../utils/lockConstants";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";

export type PinSetupMode = "set" | "change" | "verify_disable";

interface PinSetupSheetProps {
  visible: boolean;
  mode: PinSetupMode;
  busy?: boolean;
  error?: string | null;
  theme: ThemePalette;
  t: Translations;
  onClose: () => void;
  onSubmitSet: (pin: string) => Promise<boolean>;
  onSubmitChange: (oldPin: string, newPin: string) => Promise<boolean>;
  onSubmitDisable: (currentPin: string) => Promise<boolean>;
}

export function PinSetupSheet({
  visible,
  mode,
  busy = false,
  error = null,
  theme,
  t,
  onClose,
  onSubmitSet,
  onSubmitChange,
  onSubmitDisable,
}: PinSetupSheetProps) {
  const [currentPin, setCurrentPin] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setCurrentPin("");
      setPin("");
      setConfirmPin("");
      setLocalError(null);
    }
  }, [visible, mode]);

  const title =
    mode === "change"
      ? t.changePinLabel
      : mode === "verify_disable"
        ? t.disableLockLabel
        : t.setPinLabel;

  const handleSave = async () => {
    setLocalError(null);
    if (mode === "verify_disable") {
      if (!isValidPinFormat(currentPin)) {
        setLocalError(t.wrongPin);
        return;
      }
      const ok = await onSubmitDisable(currentPin);
      if (ok) onClose();
      return;
    }

    if (mode === "change" && !isValidPinFormat(currentPin)) {
      setLocalError(t.wrongPin);
      return;
    }

    if (!isValidPinFormat(pin)) {
      setLocalError(t.enterPin);
      return;
    }
    if (pin !== confirmPin) {
      setLocalError(t.pinsDoNotMatch);
      return;
    }

    const ok =
      mode === "change"
        ? await onSubmitChange(currentPin, pin)
        : await onSubmitSet(pin);
    if (ok) onClose();
  };

  const displayError =
    localError ?? (error === "wrong_pin" ? t.wrongPin : error ? error : null);

  return (
    <BottomSheet
      visible={visible}
      title={title}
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
          <AppButton
            label={mode === "verify_disable" ? t.disableLockLabel : t.save}
            variant={mode === "verify_disable" ? "danger" : "primary"}
            loading={busy}
            theme={theme}
            onPress={() => void handleSave()}
          />
        </View>
      }
    >
      <View style={styles.body}>
        {(mode === "change" || mode === "verify_disable") && (
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              {t.currentPinLabel}
            </Text>
            <TextInput
              value={currentPin}
              onChangeText={(v) => setCurrentPin(v.replace(/\D/g, ""))}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={PIN_LENGTH}
              placeholder="••••••"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
            />
          </View>
        )}

        {mode !== "verify_disable" && (
          <>
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {mode === "change" ? t.newPinLabel : t.setPinLabel}
              </Text>
              <TextInput
                value={pin}
                onChangeText={(v) => setPin(v.replace(/\D/g, ""))}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={PIN_LENGTH}
                placeholder="••••••"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {t.confirmPinLabel}
              </Text>
              <TextInput
                value={confirmPin}
                onChangeText={(v) => setConfirmPin(v.replace(/\D/g, ""))}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={PIN_LENGTH}
                placeholder="••••••"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
              />
            </View>
          </>
        )}

        {displayError && (
          <Text style={[styles.errorText, { color: theme.expense }]}>
            {displayError}
          </Text>
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: 14 },
  fieldGroup: { gap: 6 },
  label: { fontSize: 13, fontWeight: "600" },
  input: {
    borderWidth: 1.5,
    borderRadius: 14,
    minHeight: 58,
    paddingHorizontal: 18,
    paddingVertical: 14,
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: 10,
    textAlign: "center",
  },
  errorText: { fontSize: 13, fontWeight: "600" },
  footerRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
});
