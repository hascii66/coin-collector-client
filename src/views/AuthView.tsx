import React, { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Feather from "@expo/vector-icons/Feather";
import type { AuthViewModel } from "../hooks/useAuthViewModel";
import type { AppLanguage, ThemePreference } from "../types/settings";
import type { Translations } from "../utils/i18n";
import type { ThemePalette } from "../utils/theme";

const APP_ICON = require("../../assets/icon.png");

interface AuthViewProps {
  vm: AuthViewModel;
  theme: ThemePalette;
  t: Translations;
  language: AppLanguage;
  onToggleLanguage: (lang: AppLanguage) => void;
  onToggleTheme: (pref: ThemePreference) => void;
}

export function AuthView({
  vm,
  theme,
  t,
  language,
  onToggleLanguage,
  onToggleTheme,
}: AuthViewProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [focused, setFocused] = useState<string | null>(null);
  const [localErr, setLocalErr] = useState<string | null>(null);

  const handleSubmit = () => {
    setLocalErr(null);
    if (!email.trim() || !email.includes("@")) {
      setLocalErr(t.authErrEmailRequired);
      return;
    }
    if (password.length < 6) {
      setLocalErr(t.authErrPasswordLength);
      return;
    }
    if (mode === "signin") {
      void vm.signIn({ email, password });
    } else {
      void vm.signUp({ email, password });
    }
  };

  const nextTheme: ThemePreference = theme.mode === "dark" ? "light" : "dark";
  const nextLang: AppLanguage = language === "en" ? "th" : "en";

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.root, { backgroundColor: theme.ground }]}
    >
      <View style={styles.topControls}>
        <Pressable
          accessibilityRole="button"
          onPress={() => onToggleLanguage(nextLang)}
          style={[
            styles.utilPill,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Feather name="globe" size={14} color={theme.textSecondary} />
          <Text style={[styles.utilText, { color: theme.text }]}>
            {language === "en" ? "EN / ไทย" : "ไทย / EN"}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.appearanceSection}
          onPress={() => onToggleTheme(nextTheme)}
          style={[
            styles.utilPill,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Feather
            name={theme.mode === "dark" ? "sun" : "moon"}
            size={15}
            color={theme.textSecondary}
          />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollCenter}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View style={styles.brandRow}>
            <Image source={APP_ICON} style={styles.brandIcon} />
            <View>
              <Text style={[styles.brand, { color: theme.text }]}>
                {t.appName}
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {t.tagline}
              </Text>
            </View>
          </View>

          {!vm.isConfigured && (
            <View style={[styles.banner, { backgroundColor: theme.warningBg }]}>
              <Feather name="info" size={15} color={theme.warningText} />
              <Text style={[styles.bannerText, { color: theme.warningText }]}>
                {t.supabaseNotConfigured}
              </Text>
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              {t.emailLabel}
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.ground,
                  borderColor:
                    focused === "email" ? theme.actionInk : theme.border,
                  color: theme.text,
                },
              ]}
              placeholder={t.emailPlaceholder}
              placeholderTextColor={theme.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              onFocus={() => setFocused("email")}
              onBlur={() => setFocused(null)}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              {t.passwordLabel}
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.ground,
                  borderColor:
                    focused === "password" ? theme.actionInk : theme.border,
                  color: theme.text,
                },
              ]}
              placeholder={t.passwordPlaceholder}
              placeholderTextColor={theme.textMuted}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              onFocus={() => setFocused("password")}
              onBlur={() => setFocused(null)}
              onSubmitEditing={handleSubmit}
            />
          </View>

          {(localErr || vm.error) && (
            <View
              style={[styles.banner, { backgroundColor: theme.expenseSoft }]}
            >
              <Feather name="alert-circle" size={15} color={theme.expense} />
              <Text style={[styles.bannerText, { color: theme.expense }]}>
                {localErr ?? vm.error}
              </Text>
            </View>
          )}

          {vm.notice && (
            <View
              style={[styles.banner, { backgroundColor: theme.incomeSoft }]}
            >
              <Feather name="check-circle" size={15} color={theme.income} />
              <Text style={[styles.bannerText, { color: theme.income }]}>
                {vm.notice}
              </Text>
            </View>
          )}

          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.primaryBtn,
              {
                backgroundColor: theme.action,
                opacity: vm.submitting ? 0.65 : pressed ? 0.92 : 1,
              },
            ]}
            onPress={handleSubmit}
            disabled={vm.submitting}
          >
            <Text style={[styles.primaryText, { color: theme.actionText }]}>
              {vm.submitting
                ? t.pleaseWait
                : mode === "signin"
                  ? t.signIn
                  : t.createAccount}
            </Text>
          </Pressable>

          <Pressable
            style={styles.switchBtn}
            onPress={() => {
              setLocalErr(null);
              vm.clearMessages();
              setMode((m) => (m === "signin" ? "signup" : "signin"));
            }}
          >
            <Text style={[styles.switchText, { color: theme.actionInk }]}>
              {mode === "signin" ? t.needAccount : t.haveAccount}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topControls: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  utilPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 38,
  },
  utilText: { fontSize: 12, fontWeight: "700" },
  scrollCenter: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 18,
  },
  card: {
    maxWidth: 420,
    width: "100%",
    alignSelf: "center",
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    gap: 16,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 4,
  },
  brandIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  brand: { fontSize: 23, fontWeight: "800", letterSpacing: -0.4 },
  subtitle: { fontSize: 13, marginTop: 2 },
  fieldGroup: { gap: 6 },
  label: { fontSize: 13, fontWeight: "600" },
  input: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    minHeight: 48,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  bannerText: { fontSize: 13, fontWeight: "600", flex: 1 },
  primaryBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    minHeight: 50,
    justifyContent: "center",
  },
  primaryText: { fontWeight: "700", fontSize: 15 },
  switchBtn: {
    alignItems: "center",
    paddingVertical: 8,
    minHeight: 44,
    justifyContent: "center",
  },
  switchText: { fontSize: 14, fontWeight: "600" },
});
