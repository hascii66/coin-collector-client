import React, { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { AppButton, BrandCoinBadge } from "../components/common";
import type { AuthViewModel } from "../hooks/useAuthViewModel";
import type { AppLanguage, ThemePreference } from "../types/settings";
import { formatCurrency } from "../utils/format";
import type { Translations } from "../utils/i18n";
import { pressFeedback, type ThemePalette } from "../utils/theme";

const APP_ICON = require("../../assets/icon.png");
const USE_NATIVE_DRIVER = Platform.OS !== "web";
const EASE_OUT_EXPO = Easing.bezier(0.16, 1, 0.3, 1);

interface AuthViewProps {
  vm: AuthViewModel;
  theme: ThemePalette;
  t: Translations;
  language: AppLanguage;
  onToggleLanguage: (lang: AppLanguage) => void;
  onToggleTheme: (pref: ThemePreference) => void;
}

type AuthStep = "landing" | "signin" | "signup";

export function AuthView({
  vm,
  theme,
  t,
  language,
  onToggleLanguage,
  onToggleTheme,
}: AuthViewProps) {
  const { width } = useWindowDimensions();
  const isWide = width >= 860;

  const [step, setStep] = useState<AuthStep>(() =>
    vm.verificationStatus && vm.verificationStatus !== "idle"
      ? "signin"
      : "landing",
  );
  const [activeSlide, setActiveSlide] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);
  const [localErr, setLocalErr] = useState<string | null>(null);

  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const confirmRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  // Authored landing + step transition animated values (transform & opacity only).
  const heroEnter = useRef(new Animated.Value(0)).current;
  const showcaseEnter = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(1)).current;
  const formEnter = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (vm.verificationStatus && vm.verificationStatus !== "idle") {
      setStep("signin");
    }
  }, [vm.verificationStatus]);

  useEffect(() => {
    let mounted = true;
    if (
      Platform.OS === "web" &&
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function"
    ) {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      setReducedMotion(mq.matches);
      const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener?.("change", onChange);
      return () => mq.removeEventListener?.("change", onChange);
    }
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReducedMotion(enabled);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // Entrance choreography when landing is shown, or card arrival on signin/signup.
  useEffect(() => {
    if (step === "landing") {
      if (reducedMotion) {
        heroEnter.setValue(1);
        showcaseEnter.setValue(1);
        return;
      }
      heroEnter.setValue(0);
      showcaseEnter.setValue(0);
      Animated.stagger(90, [
        Animated.timing(heroEnter, {
          toValue: 1,
          duration: 420,
          easing: EASE_OUT_EXPO,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(showcaseEnter, {
          toValue: 1,
          duration: 480,
          easing: EASE_OUT_EXPO,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start();
      return;
    }

    if (reducedMotion) {
      formEnter.setValue(1);
      return;
    }
    formEnter.setValue(0);
    Animated.timing(formEnter, {
      toValue: 1,
      duration: 280,
      easing: EASE_OUT_EXPO,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [step, reducedMotion, heroEnter, showcaseEnter, formEnter]);

  // Auto-cycle live showcase preview every 3.8s while landing is visible (respects tab visibility & reduced motion).
  useEffect(() => {
    if (step !== "landing" || reducedMotion) return;
    const timer = setInterval(() => {
      if (
        Platform.OS === "web" &&
        typeof document !== "undefined" &&
        document.visibilityState === "hidden"
      ) {
        return;
      }
      setActiveSlide((prev) => (prev + 1) % 3);
    }, 3800);
    return () => clearInterval(timer);
  }, [step, reducedMotion]);

  // Crisp transition whenever active showcase preview changes.
  useEffect(() => {
    if (reducedMotion) {
      slideAnim.setValue(1);
      return;
    }
    slideAnim.setValue(0);
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 260,
      easing: EASE_OUT_EXPO,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [activeSlide, reducedMotion, slideAnim]);

  const goToStep = (next: AuthStep) => {
    if (next === step) return;
    setStep(next);
    setLocalErr(null);
    setConfirmPassword("");
    setShowPassword(false);
    vm.clearMessages();
  };

  const handleSubmit = () => {
    setLocalErr(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setLocalErr(t.authErrEmailRequired);
      return;
    }
    if (password.length < 6) {
      setLocalErr(t.authErrPasswordLength);
      return;
    }
    if (step === "signup" && password !== confirmPassword) {
      setLocalErr(t.authErrPasswordMismatch);
      return;
    }
    if (step === "signin") {
      void vm.signIn({ email: trimmedEmail, password });
    } else if (step === "signup") {
      void vm.signUp({ email: trimmedEmail, password });
    }
  };

  const nextTheme: ThemePreference = theme.mode === "dark" ? "light" : "dark";
  const nextLang: AppLanguage = language === "en" ? "th" : "en";
  const isDark = theme.mode === "dark";

  // Ocean-teal showcase surface matching SummaryCard hero tokens.
  const heroBg = isDark ? "#122427" : "#13373B";
  const heroBorder = isDark ? "#214046" : "#1E4C52";
  const heroItemBg = isDark
    ? "rgba(255, 255, 255, 0.05)"
    : "rgba(255, 255, 255, 0.07)";
  const heroItemActiveBg = isDark
    ? "rgba(133, 204, 209, 0.16)"
    : "rgba(133, 204, 209, 0.2)";
  const passwordValid = password.length >= 6;
  const webNoOutline =
    Platform.OS === "web" ? ({ outlineStyle: "none" } as any) : null;

  const showcaseSlides: {
    icon: React.ComponentProps<typeof Feather>["name"];
    label: string;
    metricTitle: string;
    metricValue: string;
    metricSub: string;
    metricTone: string;
    inAmt: string;
    outAmt: string;
  }[] = [
    {
      icon: "zap",
      label: t.authHighlightLedger,
      metricTitle: t.netBalance,
      metricValue: formatCurrency(24580, "THB", language),
      metricSub: t.authPreviewCycleLabel,
      metricTone: "#F4FAFA",
      inAmt: `+${formatCurrency(45000, "THB", language)}`,
      outAmt: `-${formatCurrency(20420, "THB", language)}`,
    },
    {
      icon: "globe",
      label: t.authHighlightWallets,
      metricTitle: t.authPreviewTripLabel,
      metricValue: formatCurrency(48000, "JPY", language),
      metricSub: `≈ ${formatCurrency(11520, "THB", language)}`,
      metricTone: "#85CCD1",
      inAmt: formatCurrency(120000, "JPY", language),
      outAmt: `-${formatCurrency(48000, "JPY", language)}`,
    },
    {
      icon: "shield",
      label: t.authHighlightPrivate,
      metricTitle: t.appName,
      metricValue: `${t.formatCsv} · ${t.formatJson}`,
      metricSub: t.authPreviewSyncLabel,
      metricTone: "#5CE09B",
      inAmt: "100%",
      outAmt: "RLS",
    },
  ];

  const currentSlide = showcaseSlides[activeSlide] ?? showcaseSlides[0];

  const heroTranslateY = heroEnter.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 0],
  });
  const showcaseTranslateY = showcaseEnter.interpolate({
    inputRange: [0, 1],
    outputRange: [18, 0],
  });
  const slideTranslateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [8, 0],
  });
  const formTranslateY = formEnter.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 0],
  });

  const inputBoxStyle = (field: string) => [
    styles.inputRow,
    {
      backgroundColor: focused === field ? theme.card : theme.ground,
      borderColor: focused === field ? theme.actionInk : theme.border,
    },
  ];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.root, { backgroundColor: theme.ground }]}
    >
      <View style={styles.topBar}>
        <View style={styles.topLeft}>
          {step !== "landing" ? (
            <AppButton
              label={t.backLabel}
              icon="arrow-left"
              variant="ghost"
              size="sm"
              theme={theme}
              onPress={() => goToStep("landing")}
              style={styles.backBtn}
            />
          ) : (
            <View style={styles.topBrand}>
              <Image source={APP_ICON} style={styles.topBrandIcon} />
              <Text style={[styles.topBrandName, { color: theme.text }]}>
                {t.appName}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.topRight}>
          <AppButton
            label={t.languageSwitchShort}
            icon="globe"
            variant="outline"
            size="sm"
            theme={theme}
            onPress={() => onToggleLanguage(nextLang)}
            style={styles.utilBtn}
          />
          <AppButton
            label=""
            icon={isDark ? "sun" : "moon"}
            accessibilityLabel={t.appearanceSection}
            variant="outline"
            size="sm"
            theme={theme}
            onPress={() => onToggleTheme(nextTheme)}
            style={styles.utilIconBtn}
          />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollCenter}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {step === "landing" ? (
          <View style={[styles.landingWrap, isWide && styles.landingWrapWide]}>
            <Animated.View
              style={[
                styles.landingMain,
                isWide && styles.landingMainWide,
                {
                  opacity: heroEnter,
                  transform: [{ translateY: heroTranslateY }],
                },
              ]}
            >
              <BrandCoinBadge
                theme={theme}
                size="md"
                style={styles.coinBadge}
              />

              <Text style={[styles.landingHeading, { color: theme.text }]}>
                {t.authLandingHeadline}
              </Text>
              <Text style={[styles.landingSub, { color: theme.textSecondary }]}>
                {t.tagline}
              </Text>

              {!vm.isConfigured && (
                <View
                  style={[styles.banner, { backgroundColor: theme.warningBg }]}
                >
                  <Feather name="info" size={15} color={theme.warningText} />
                  <Text
                    style={[styles.bannerText, { color: theme.warningText }]}
                  >
                    {t.supabaseNotConfigured}
                  </Text>
                </View>
              )}

              <View
                style={[
                  styles.landingActions,
                  isWide && styles.landingActionsRow,
                ]}
              >
                <AppButton
                  label={t.signIn}
                  icon="log-in"
                  variant="primary"
                  size="lg"
                  fullWidth={!isWide}
                  theme={theme}
                  onPress={() => goToStep("signin")}
                  style={[styles.ctaBtn, isWide && styles.ctaBtnWide]}
                />
                <AppButton
                  label={t.createAccount}
                  icon="user-plus"
                  variant="outline"
                  size="lg"
                  fullWidth={!isWide}
                  theme={theme}
                  onPress={() => goToStep("signup")}
                  style={[styles.ctaBtn, isWide && styles.ctaBtnWide]}
                />
              </View>
            </Animated.View>

            <Animated.View
              style={[
                styles.landingShowcase,
                isWide && styles.landingShowcaseWide,
                {
                  backgroundColor: heroBg,
                  borderColor: heroBorder,
                  opacity: showcaseEnter,
                  transform: [{ translateY: showcaseTranslateY }],
                },
              ]}
            >
              <Animated.View
                style={[
                  styles.livePreviewBox,
                  {
                    opacity: slideAnim,
                    transform: [{ translateY: slideTranslateY }],
                  },
                ]}
              >
                <View style={styles.livePreviewTop}>
                  <Text style={styles.livePreviewTitle}>
                    {currentSlide.metricTitle}
                  </Text>
                  <View style={styles.liveDotWrap}>
                    <View style={styles.liveDot} />
                  </View>
                </View>
                <Text
                  style={[
                    styles.livePreviewVal,
                    {
                      color: currentSlide.metricTone,
                      fontVariant: ["tabular-nums"],
                    },
                  ]}
                >
                  {currentSlide.metricValue}
                </Text>
                <Text style={styles.livePreviewSub}>
                  {currentSlide.metricSub}
                </Text>
                <View style={styles.livePreviewMetrics}>
                  <View style={styles.liveMetricPill}>
                    <Text
                      style={[
                        styles.liveMetricIn,
                        { fontVariant: ["tabular-nums"] },
                      ]}
                    >
                      {currentSlide.inAmt}
                    </Text>
                  </View>
                  <View style={styles.liveMetricPill}>
                    <Text
                      style={[
                        styles.liveMetricOut,
                        { fontVariant: ["tabular-nums"] },
                      ]}
                    >
                      {currentSlide.outAmt}
                    </Text>
                  </View>
                </View>
              </Animated.View>

              <View style={styles.heroHighlights}>
                {showcaseSlides.map((item, idx) => {
                  const active = idx === activeSlide;
                  return (
                    <Pressable
                      key={item.icon}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => setActiveSlide(idx)}
                      style={({ pressed }) => [
                        styles.heroHighlightRow,
                        {
                          backgroundColor: active
                            ? heroItemActiveBg
                            : heroItemBg,
                          borderColor: active
                            ? "rgba(133, 204, 209, 0.45)"
                            : "transparent",
                        },
                        pressFeedback(pressed),
                      ]}
                    >
                      <View
                        style={[
                          styles.heroHighlightIcon,
                          active && styles.heroHighlightIconActive,
                        ]}
                      >
                        <Feather
                          name={item.icon}
                          size={15}
                          color={active ? "#0D2426" : "#85CCD1"}
                        />
                      </View>
                      <Text
                        style={[
                          styles.heroHighlightText,
                          active && styles.heroHighlightTextActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </Animated.View>
          </View>
        ) : (
          <Animated.View
            style={[
              styles.formCard,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
                shadowColor: "#000000",
                shadowOpacity: isDark ? 0.35 : 0.06,
                opacity: formEnter,
                transform: [{ translateY: formTranslateY }],
              },
            ]}
          >
            <View style={styles.formHeader}>
              <BrandCoinBadge
                theme={theme}
                size="sm"
                style={styles.coinBadge}
              />
              <Text style={[styles.heading, { color: theme.text }]}>
                {step === "signin" ? t.authWelcomeTitle : t.authCreateTitle}
              </Text>
              <Text
                style={[styles.headingSub, { color: theme.textSecondary }]}
              >
                {step === "signin"
                  ? t.authWelcomeSubtitle
                  : t.authCreateSubtitle}
              </Text>
            </View>

            {!vm.isConfigured && (
              <View
                style={[styles.banner, { backgroundColor: theme.warningBg }]}
              >
                <Feather name="info" size={15} color={theme.warningText} />
                <Text style={[styles.bannerText, { color: theme.warningText }]}>
                  {t.supabaseNotConfigured}
                </Text>
              </View>
            )}

            <View style={styles.fieldsWrap}>
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  {t.emailLabel}
                </Text>
                <View style={inputBoxStyle("email")}>
                  <Feather
                    name="mail"
                    size={16}
                    color={
                      focused === "email" ? theme.actionInk : theme.textMuted
                    }
                  />
                  <TextInput
                    style={[styles.input, { color: theme.text }, webNoOutline]}
                    placeholder={t.emailPlaceholder}
                    placeholderTextColor={theme.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    textContentType="emailAddress"
                    keyboardType="email-address"
                    returnKeyType="next"
                    value={email}
                    onChangeText={(v) => {
                      setEmail(v);
                      if (localErr) setLocalErr(null);
                    }}
                    onFocus={() => setFocused("email")}
                    onBlur={() => setFocused(null)}
                    onSubmitEditing={() => passwordRef.current?.focus()}
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  {t.passwordLabel}
                </Text>
                <View style={inputBoxStyle("password")}>
                  <Feather
                    name="lock"
                    size={16}
                    color={
                      focused === "password" ? theme.actionInk : theme.textMuted
                    }
                  />
                  <TextInput
                    ref={passwordRef}
                    style={[styles.input, { color: theme.text }, webNoOutline]}
                    placeholder={t.passwordPlaceholder}
                    placeholderTextColor={theme.textMuted}
                    secureTextEntry={!showPassword}
                    autoComplete={
                      step === "signin" ? "current-password" : "new-password"
                    }
                    textContentType={
                      step === "signin" ? "password" : "newPassword"
                    }
                    returnKeyType={step === "signup" ? "next" : "done"}
                    value={password}
                    onChangeText={(v) => {
                      setPassword(v);
                      if (localErr) setLocalErr(null);
                    }}
                    onFocus={() => setFocused("password")}
                    onBlur={() => setFocused(null)}
                    onSubmitEditing={() => {
                      if (step === "signup") {
                        confirmRef.current?.focus();
                      } else {
                        handleSubmit();
                      }
                    }}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      showPassword ? t.hidePassword : t.showPassword
                    }
                    onPress={() => setShowPassword((v) => !v)}
                    style={({ pressed }) => [
                      styles.eyeBtn,
                      pressFeedback(pressed),
                    ]}
                  >
                    <Feather
                      name={showPassword ? "eye-off" : "eye"}
                      size={16}
                      color={theme.textMuted}
                    />
                  </Pressable>
                </View>

                {step === "signup" && (
                  <View style={styles.passwordHintRow}>
                    <Feather
                      name={passwordValid ? "check-circle" : "circle"}
                      size={13}
                      color={passwordValid ? theme.income : theme.textMuted}
                    />
                    <Text
                      style={[
                        styles.passwordHintText,
                        {
                          color: passwordValid ? theme.income : theme.textMuted,
                        },
                      ]}
                    >
                      {t.passwordPlaceholder}
                    </Text>
                  </View>
                )}
              </View>

              {step === "signup" && (
                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    {t.confirmPasswordLabel}
                  </Text>
                  <View style={inputBoxStyle("confirm")}>
                    <Feather
                      name="lock"
                      size={16}
                      color={
                        focused === "confirm"
                          ? theme.actionInk
                          : theme.textMuted
                      }
                    />
                    <TextInput
                      ref={confirmRef}
                      style={[styles.input, { color: theme.text }, webNoOutline]}
                      placeholder={t.confirmPasswordPlaceholder}
                      placeholderTextColor={theme.textMuted}
                      secureTextEntry={!showPassword}
                      autoComplete="new-password"
                      textContentType="newPassword"
                      returnKeyType="done"
                      value={confirmPassword}
                      onChangeText={(v) => {
                        setConfirmPassword(v);
                        if (localErr) setLocalErr(null);
                      }}
                      onFocus={() => setFocused("confirm")}
                      onBlur={() => setFocused(null)}
                      onSubmitEditing={handleSubmit}
                    />
                  </View>
                </View>
              )}
            </View>

            {(localErr || vm.error) && (
              <View
                style={[styles.banner, { backgroundColor: theme.expenseSoft }]}
              >
                <Feather name="alert-circle" size={15} color={theme.expense} />
                <Text style={[styles.bannerText, { color: theme.expense }]}>
                  {localErr ??
                    (vm.verificationStatus === "error"
                      ? `${t.emailVerifyLinkFailed} (${vm.error})`
                      : vm.error)}
                </Text>
              </View>
            )}

            {(vm.notice || vm.verificationStatus === "verified") && (
              <View
                style={[styles.banner, { backgroundColor: theme.incomeSoft }]}
              >
                <Feather name="check-circle" size={15} color={theme.income} />
                <Text style={[styles.bannerText, { color: theme.income }]}>
                  {vm.verificationStatus === "verified"
                    ? t.emailVerifiedReadyToSignIn
                    : vm.notice}
                </Text>
              </View>
            )}

            {vm.canResendVerification && (
              <AppButton
                label={t.resendVerificationEmail}
                variant="soft"
                size="sm"
                icon="mail"
                fullWidth
                disabled={vm.submitting}
                theme={theme}
                onPress={() => {
                  setLocalErr(null);
                  void vm.resendVerification(email);
                }}
              />
            )}

            <AppButton
              label={
                vm.submitting
                  ? t.pleaseWait
                  : step === "signin"
                    ? t.signIn
                    : t.createAccount
              }
              icon={step === "signin" ? "log-in" : "user-plus"}
              variant="primary"
              size="lg"
              fullWidth
              loading={vm.submitting}
              theme={theme}
              onPress={handleSubmit}
              style={styles.ctaBtn}
            />

            <AppButton
              label={step === "signin" ? t.needAccount : t.haveAccount}
              variant="ghost"
              size="sm"
              fullWidth
              theme={theme}
              onPress={() => goToStep(step === "signin" ? "signup" : "signin")}
              style={styles.switchBtn}
              labelStyle={{ color: theme.actionInk }}
            />
          </Animated.View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 6,
  },
  topLeft: { flexDirection: "row", alignItems: "center" },
  topRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  topBrand: { flexDirection: "row", alignItems: "center", gap: 8 },
  topBrandIcon: { width: 26, height: 26, borderRadius: 7 },
  topBrandName: { fontSize: 15, fontWeight: "800", letterSpacing: -0.3 },
  backBtn: { minHeight: 36, paddingHorizontal: 10, borderRadius: 10 },
  utilBtn: { borderRadius: 99, minHeight: 36, paddingHorizontal: 12 },
  utilIconBtn: {
    borderRadius: 99,
    minHeight: 36,
    minWidth: 36,
    paddingHorizontal: 10,
  },
  scrollCenter: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  landingWrap: {
    maxWidth: 460,
    width: "100%",
    alignSelf: "center",
    gap: 24,
  },
  landingWrapWide: {
    maxWidth: 940,
    flexDirection: "row",
    alignItems: "center",
    gap: 40,
  },
  landingMain: {
    gap: 14,
  },
  landingMainWide: {
    flex: 1.02,
  },
  coinBadge: {
    marginBottom: 4,
  },
  landingHeading: {
    fontSize: 32,
    fontWeight: "800",
    letterSpacing: -0.8,
    lineHeight: 38,
  },
  landingSub: {
    fontSize: 15,
    lineHeight: 22,
  },
  landingActions: {
    gap: 10,
    marginTop: 10,
  },
  landingActionsRow: {
    flexDirection: "row",
    gap: 12,
  },
  ctaBtn: { minHeight: 52, borderRadius: 14 },
  ctaBtnWide: { minWidth: 170, paddingHorizontal: 22 },
  landingShowcase: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 22,
    gap: 16,
  },
  landingShowcaseWide: {
    flex: 0.98,
    padding: 26,
  },
  livePreviewBox: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    borderColor: "rgba(133, 204, 209, 0.22)",
    borderWidth: 1,
    borderRadius: 16,
    padding: 18,
    gap: 6,
  },
  livePreviewTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  livePreviewTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#A5D8DC",
    letterSpacing: 0.2,
  },
  liveDotWrap: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "rgba(92, 224, 155, 0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#5CE09B",
  },
  livePreviewVal: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  livePreviewSub: {
    fontSize: 12,
    fontWeight: "600",
    color: "#86B9BE",
  },
  livePreviewMetrics: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
  },
  liveMetricPill: {
    backgroundColor: "rgba(0, 0, 0, 0.2)",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  liveMetricIn: {
    fontSize: 12,
    fontWeight: "700",
    color: "#5CE09B",
  },
  liveMetricOut: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FF9393",
  },
  heroHighlights: { gap: 8 },
  heroHighlightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 13,
    borderWidth: 1,
  },
  heroHighlightIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: "rgba(133, 204, 209, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroHighlightIconActive: {
    backgroundColor: "#85CCD1",
  },
  heroHighlightText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: "#BBDCE0",
    lineHeight: 18,
  },
  heroHighlightTextActive: {
    color: "#F4FAFA",
    fontWeight: "700",
  },
  formCard: {
    maxWidth: 440,
    width: "100%",
    alignSelf: "center",
    borderRadius: 22,
    borderWidth: 1,
    padding: 26,
    gap: 18,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 24,
    elevation: 4,
  },
  formHeader: { gap: 6 },
  heading: { fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
  headingSub: { fontSize: 14, lineHeight: 20 },
  fieldsWrap: { gap: 14 },
  fieldGroup: { gap: 6 },
  label: { fontSize: 13, fontWeight: "700" },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 13,
    paddingLeft: 14,
    paddingRight: 8,
    minHeight: 50,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 12,
  },
  eyeBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  passwordHintRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  passwordHintText: { fontSize: 12, fontWeight: "600" },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  bannerText: { fontSize: 13, fontWeight: "600", flex: 1, lineHeight: 18 },
  switchBtn: { minHeight: 42 },
});
