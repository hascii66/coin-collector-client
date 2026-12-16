import React, { useEffect, useRef, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { ForgotPinSheet } from "./ForgotPinSheet";
import { AppButton } from "./common";
import type { AppLockViewModel } from "../hooks/useAppLock";
import type { Translations } from "../utils/i18n";
import { PIN_LENGTH } from "../utils/lockConstants";
import type { ThemePalette } from "../utils/theme";

const APP_ICON = require("../../assets/icon.png");

interface LockScreenProps {
  vm: AppLockViewModel;
  theme: ThemePalette;
  t: Translations;
  onSignOut: () => Promise<void>;
}

const KEYPAD_ROWS: (
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "0"
  | "bio"
  | "back"
)[][] = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["bio", "0", "back"],
];

export function LockScreen({ vm, theme, t, onSignOut }: LockScreenProps) {
  const [pin, setPin] = useState("");
  const pinRef = useRef("");
  const [forgotOpen, setForgotOpen] = useState(false);

  const isLockedOut = vm.cooldownRemainingSec > 0;
  const showBiometricBtn =
    vm.lockSettings.biometricEnabled && vm.biometricAvailable;
  const biometricLabel =
    vm.biometricKind === "face" ? t.useFaceId : t.useFingerprint;

  // Attempt biometric prompt once automatically when lock opens with hardware available.
  useEffect(() => {
    if (showBiometricBtn && !vm.biometricFallbackWarning) {
      void vm.unlockWithBiometric(biometricLabel);
    }
  }, [showBiometricBtn, vm.biometricFallbackWarning]);

  const handleDigit = async (digit: string) => {
    if (isLockedOut || pinRef.current.length >= PIN_LENGTH) return;
    vm.clearError();
    const next = pinRef.current + digit;
    pinRef.current = next;
    setPin(next);
    if (next.length === PIN_LENGTH) {
      const ok = await vm.unlockWithPin(next);
      if (!ok) {
        pinRef.current = "";
        setPin("");
      }
    }
  };

  const handleBackspace = () => {
    if (isLockedOut || pinRef.current.length === 0) return;
    vm.clearError();
    const next = pinRef.current.slice(0, -1);
    pinRef.current = next;
    setPin(next);
  };

  const handleSignOutReset = async () => {
    await vm.clearLockOnSignOut();
    await onSignOut();
  };

  const cooldownMsg = isLockedOut
    ? t.tooManyAttemptsTemplate.replace(
        "{seconds}",
        String(vm.cooldownRemainingSec),
      )
    : null;

  return (
    <View style={[styles.overlay, { backgroundColor: theme.ground }]}>
      <View style={styles.card}>
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Image source={APP_ICON} style={styles.icon} />
        </View>

        <Text style={[styles.title, { color: theme.text }]}>{t.appLocked}</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {t.enterPin}
        </Text>

        {vm.biometricFallbackWarning && (
          <View
            style={[
              styles.warnBanner,
              { backgroundColor: theme.warningBg, borderColor: theme.border },
            ]}
          >
            <Feather name="alert-circle" size={14} color={theme.warningText} />
            <Text style={[styles.warnText, { color: theme.warningText }]}>
              {t.biometricNotAvailable}
            </Text>
          </View>
        )}

        <View style={styles.dotsRow} accessibilityLabel={t.enterPin}>
          {Array.from({ length: PIN_LENGTH }, (_, idx) => {
            const filled = idx < pin.length;
            return (
              <View
                key={idx}
                style={[
                  styles.dot,
                  {
                    backgroundColor: filled ? theme.actionInk : "transparent",
                    borderColor: filled ? theme.actionInk : theme.borderStrong,
                  },
                ]}
              />
            );
          })}
        </View>

        {cooldownMsg ? (
          <Text style={[styles.errorText, { color: theme.expense }]}>
            {cooldownMsg}
          </Text>
        ) : vm.error === "wrong_pin" ? (
          <Text style={[styles.errorText, { color: theme.expense }]}>
            {t.wrongPin}
          </Text>
        ) : (
          <View style={styles.errorSpacer} />
        )}

        <View style={styles.keypad}>
          {KEYPAD_ROWS.map((row, rIdx) => (
            <View key={rIdx} style={styles.keyRow}>
              {row.map((cell) => {
                if (cell === "bio") {
                  if (!showBiometricBtn) {
                    return <View key="spacer" style={styles.keyCell} />;
                  }
                  return (
                    <View key="bio" style={styles.keyCell}>
                      <AppButton
                        label=""
                        icon="shield"
                        accessibilityLabel={biometricLabel}
                        variant="outline"
                        size="lg"
                        disabled={isLockedOut}
                        theme={theme}
                        onPress={() =>
                          void vm.unlockWithBiometric(biometricLabel)
                        }
                        style={styles.keyBtn}
                      />
                    </View>
                  );
                }
                if (cell === "back") {
                  return (
                    <View key="back" style={styles.keyCell}>
                      <AppButton
                        label=""
                        icon="delete"
                        accessibilityLabel={t.delete}
                        variant="outline"
                        size="lg"
                        disabled={isLockedOut || pin.length === 0}
                        theme={theme}
                        onPress={handleBackspace}
                        style={styles.keyBtn}
                      />
                    </View>
                  );
                }
                return (
                  <View key={cell} style={styles.keyCell}>
                    <AppButton
                      label={cell}
                      variant="outline"
                      size="lg"
                      disabled={isLockedOut}
                      theme={theme}
                      onPress={() => void handleDigit(cell)}
                      style={styles.keyBtn}
                      labelStyle={styles.keyDigit}
                    />
                  </View>
                );
              })}
            </View>
          ))}
        </View>

        {showBiometricBtn && (
          <AppButton
            label={biometricLabel}
            icon="shield"
            variant="soft"
            theme={theme}
            onPress={() => void vm.unlockWithBiometric(biometricLabel)}
          />
        )}

        <AppButton
          label={t.forgotPin}
          variant="ghost"
          size="sm"
          theme={theme}
          onPress={() => setForgotOpen(true)}
        />
      </View>

      <ForgotPinSheet
        visible={forgotOpen}
        theme={theme}
        t={t}
        onClose={() => setForgotOpen(false)}
        onConfirmSignOut={handleSignOutReset}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 50,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 340,
    alignItems: "center",
    gap: 12,
  },
  iconWrap: {
    width: 68,
    height: 68,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  icon: { width: 44, height: 44, borderRadius: 10 },
  title: { fontSize: 22, fontWeight: "800" },
  subtitle: { fontSize: 14 },
  warnBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  warnText: { fontSize: 12, fontWeight: "600", flex: 1 },
  dotsRow: { flexDirection: "row", gap: 16, marginVertical: 10 },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
  },
  errorText: {
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
    minHeight: 18,
  },
  errorSpacer: { minHeight: 18 },
  keypad: { width: "100%", gap: 10, marginTop: 4 },
  keyRow: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  keyCell: { flex: 1, alignItems: "center" },
  keyBtn: {
    width: "100%",
    minHeight: 62,
    borderRadius: 16,
  },
  keyDigit: {
    fontSize: 22,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
});
