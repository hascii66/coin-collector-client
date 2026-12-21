import React, { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { BottomSheet } from "../components/BottomSheet";
import { BiometricSetupSheet } from "../components/BiometricSetupSheet";
import { ImportSheet } from "../components/ImportSheet";
import { PinSetupSheet, type PinSetupMode } from "../components/PinSetupSheet";
import { SettingsSkeleton } from "../components/SkeletonRows";
import {
  SUPPORTED_CURRENCIES,
  type AppLanguage,
  type ThemePreference,
} from "../types/settings";
import type { AccountDTO } from "../types/account";
import { AppButton, AppCard, AppChip } from "../components/common";
import type { AppLockViewModel } from "../hooks/useAppLock";
import { useImport } from "../hooks/useImport";
import { useScreenshotGroups } from "../hooks/useScreenshotGroups";
import type { SettingsViewModel } from "../hooks/useSettingsViewModel";
import type { SlipCaptureViewModel } from "../hooks/useSlipCapture";
import { formatSourceAppLabel } from "../types/slip";
import { formatCurrency } from "../utils/format";
import type { LockMode } from "../types/lock";
import { getAppVersionDisplay } from "../utils/appVersion";
import { LOCK_AFTER_OPTIONS } from "../utils/lockConstants";

interface SettingsViewProps {
  vm: SettingsViewModel;
  lockVm?: AppLockViewModel;
  slipVm?: SlipCaptureViewModel;
  accounts?: AccountDTO[];
  defaultAccountId?: string | null;
  userEmail: string;
  isDesktop: boolean;
  onSignOut: () => Promise<void>;
  onOpenRecurring: () => void;
  onOpenAccounts?: () => void;
  onOpenCategories?: () => void;
  onOpenBudgets?: () => void;
  onImported?: () => void | Promise<void>;
}

const DAY_ROWS = [
  [1, 2, 3, 4, 5, 6, 7],
  [8, 9, 10, 11, 12, 13, 14],
  [15, 16, 17, 18, 19, 20, 21],
  [22, 23, 24, 25, 26, 27, 28],
];

// Preserves scroll position across sub-page navigation (Accounts, Recurring, Categories, Budgets).
let lastSettingsScrollY = 0;

export function resetSettingsScrollPosition(): void {
  lastSettingsScrollY = 0;
}

export function SettingsView({
  vm,
  lockVm,
  slipVm,
  accounts = [],
  defaultAccountId = null,
  userEmail,
  isDesktop,
  onSignOut,
  onOpenRecurring,
  onOpenAccounts,
  onOpenCategories,
  onOpenBudgets,
  onImported,
}: SettingsViewProps) {
  const { theme, t, settings } = vm;
  const [daySheetOpen, setDaySheetOpen] = useState(false);
  const [importSheetOpen, setImportSheetOpen] = useState(false);
  const importVm = useImport("personal", t, {
    defaultAccountId,
    onSuccess: onImported,
  });
  const groupsVm = useScreenshotGroups(onImported);
  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<
    string | null
  >(null);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const restoredScrollRef = useRef(lastSettingsScrollY <= 0);
  const restoreAttemptsRef = useRef(0);

  const getDomScrollNode = (): HTMLElement | null => {
    const raw = scrollRef.current as {
      getScrollableNode?: () => unknown;
    } | null;
    const node = raw?.getScrollableNode?.();
    if (
      node &&
      typeof node === "object" &&
      "scrollTop" in node &&
      typeof (node as HTMLElement).scrollTop === "number"
    ) {
      return node as HTMLElement;
    }
    return null;
  };

  const captureScrollPosition = () => {
    const node = getDomScrollNode();
    if (node) {
      lastSettingsScrollY = node.scrollTop;
    }
  };

  const restoreScrollIfNeeded = () => {
    if (
      restoredScrollRef.current ||
      vm.loading ||
      lastSettingsScrollY <= 0 ||
      !scrollRef.current
    ) {
      return;
    }
    const targetY = lastSettingsScrollY;
    const node = getDomScrollNode();
    if (node) {
      const maxScroll = Math.max(0, node.scrollHeight - node.clientHeight);
      if (maxScroll < targetY && restoreAttemptsRef.current < 15) {
        restoreAttemptsRef.current += 1;
        return;
      }
      node.scrollTop = targetY;
      restoredScrollRef.current =
        Math.abs(node.scrollTop - targetY) <= 4 ||
        restoreAttemptsRef.current >= 15;
      restoreAttemptsRef.current += 1;
      return;
    }
    scrollRef.current.scrollTo?.({ y: targetY, animated: false });
    restoredScrollRef.current = true;
  };

  useEffect(() => {
    if (vm.loading || lastSettingsScrollY <= 0) {
      restoredScrollRef.current = true;
      return;
    }
    restoredScrollRef.current = false;
    restoreAttemptsRef.current = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const schedule = () => {
      restoreScrollIfNeeded();
      if (!restoredScrollRef.current && restoreAttemptsRef.current < 15) {
        timers.push(setTimeout(schedule, 30));
      }
    };
    const rafId =
      typeof requestAnimationFrame === "function"
        ? requestAnimationFrame(schedule)
        : null;
    if (rafId === null) {
      timers.push(setTimeout(schedule, 0));
    }
    return () => {
      if (rafId !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(rafId);
      }
      timers.forEach((tid) => clearTimeout(tid));
    };
  }, [vm.loading]);

  const navigateAway = (cb?: () => void) => {
    if (!cb) return;
    captureScrollPosition();
    cb();
  };
  const [lockAfterSheetOpen, setLockAfterSheetOpen] = useState(false);
  const [pinSheetOpen, setPinSheetOpen] = useState(false);
  const [pinSheetMode, setPinSheetMode] = useState<PinSetupMode>("set");
  const [pendingBioTarget, setPendingBioTarget] = useState<LockMode | null>(
    null,
  );
  const [bioSheetOpen, setBioSheetOpen] = useState(false);
  const [bioNotice, setBioNotice] = useState<string | null>(null);

  const formatLockAfter = (mins: number) =>
    mins === 0
      ? t.lockImmediately
      : t.lockMinutesTemplate.replace("{n}", String(mins));

  const lockModeOptions: { key: LockMode; label: string }[] = [
    { key: "off", label: t.lockOff },
    { key: "pin", label: t.lockPin },
    { key: "biometric", label: t.lockBiometric },
    { key: "pin_or_biometric", label: t.lockPinOrBiometric },
  ];

  const handleSelectLockMode = (nextMode: LockMode) => {
    if (!lockVm) return;
    setBioNotice(null);
    lockVm.clearError();
    if (nextMode === lockVm.lockSettings.mode) return;

    if (nextMode === "off") {
      setPinSheetMode("verify_disable");
      setPinSheetOpen(true);
      return;
    }

    if (nextMode === "biometric" || nextMode === "pin_or_biometric") {
      if (!lockVm.biometricAvailable) {
        setBioNotice(t.biometricNotAvailable);
        return;
      }
      if (!lockVm.lockSettings.pinHash) {
        setPendingBioTarget(nextMode);
        setPinSheetMode("set");
        setPinSheetOpen(true);
        return;
      }
      setPendingBioTarget(nextMode);
      setBioSheetOpen(true);
      return;
    }

    // nextMode === "pin"
    if (!lockVm.lockSettings.pinHash) {
      setPendingBioTarget(null);
      setPinSheetMode("set");
      setPinSheetOpen(true);
      return;
    }
    void lockVm.enableLock("pin");
  };

  const themeOptions: {
    key: ThemePreference;
    label: string;
    icon: React.ComponentProps<typeof Feather>["name"];
  }[] = [
    { key: "system", label: t.themeSystem, icon: "smartphone" },
    { key: "light", label: t.themeLight, icon: "sun" },
    { key: "dark", label: t.themeDark, icon: "moon" },
  ];

  const langOptions: { key: AppLanguage; label: string }[] = [
    { key: "en", label: t.langEnglish },
    { key: "th", label: t.langThai },
  ];

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.root}
      contentContainerStyle={[
        styles.content,
        isDesktop && styles.contentDesktop,
      ]}
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={16}
      onScroll={(e) => {
        if (!restoredScrollRef.current) return;
        const y = e.nativeEvent?.contentOffset?.y;
        if (typeof y === "number" && Number.isFinite(y)) {
          lastSettingsScrollY = y;
        }
      }}
      onLayout={restoreScrollIfNeeded}
      onContentSizeChange={restoreScrollIfNeeded}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>
          {t.settingsTitle}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {t.settingsSubtitle}
        </Text>
      </View>

      {vm.loading ? (
        <SettingsSkeleton theme={theme} isDesktop={isDesktop} />
      ) : (
        <>
          <View style={[styles.twoCol, isDesktop && styles.twoColDesktop]}>
            <View
              style={[
                styles.card,
                isDesktop && styles.cardFlex,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {t.appearanceSection}
              </Text>
              <View
                style={[styles.segmented, { backgroundColor: theme.surface }]}
              >
                {themeOptions.map((opt) => {
                  const active = settings.theme === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => void vm.updateTheme(opt.key)}
                      style={[
                        styles.segBtn,
                        active && {
                          backgroundColor: theme.card,
                          borderColor: theme.border,
                          borderWidth: 1,
                        },
                      ]}
                    >
                      <Feather
                        name={opt.icon}
                        size={14}
                        color={active ? theme.actionInk : theme.textMuted}
                      />
                      <Text
                        style={[
                          styles.segText,
                          { color: active ? theme.actionInk : theme.textMuted },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View
              style={[
                styles.card,
                isDesktop && styles.cardFlex,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {t.languageSection}
              </Text>
              <View
                style={[styles.segmented, { backgroundColor: theme.surface }]}
              >
                {langOptions.map((opt) => {
                  const active = settings.language === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => void vm.updateLanguage(opt.key)}
                      style={[
                        styles.segBtn,
                        active && {
                          backgroundColor: theme.card,
                          borderColor: theme.border,
                          borderWidth: 1,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.segText,
                          { color: active ? theme.actionInk : theme.textMuted },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t.currencySection}
            </Text>
            <View style={styles.chips}>
              {SUPPORTED_CURRENCIES.map((code) => {
                const active = settings.currency === code;
                return (
                  <Pressable
                    key={code}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active
                          ? theme.actionSoft
                          : theme.surface,
                        borderColor: active ? theme.actionInk : theme.border,
                      },
                    ]}
                    onPress={() => void vm.updateCurrency(code)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? theme.actionInk : theme.text },
                      ]}
                    >
                      {code}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={styles.cycleHeader}>
              <View style={styles.cycleTextCol}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  {t.billingCycleSection}
                </Text>
                <Text style={[styles.hint, { color: theme.textSecondary }]}>
                  {t.billingCycleHint}
                </Text>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => setDaySheetOpen(true)}
              style={({ pressed }) => [
                styles.pickerRow,
                {
                  backgroundColor: pressed ? theme.surfaceMuted : theme.surface,
                  borderColor: theme.border,
                },
              ]}
            >
              <View style={styles.pickerLeft}>
                <View
                  style={[
                    styles.pickerIcon,
                    { backgroundColor: theme.actionSoft },
                  ]}
                >
                  <Feather name="calendar" size={16} color={theme.actionInk} />
                </View>
                <Text
                  style={[
                    styles.pickerValue,
                    { color: theme.text, fontVariant: ["tabular-nums"] },
                  ]}
                >
                  {t.dayPrefix} {settings.firstDayOfMonth}
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={theme.textMuted} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                importVm.reset();
                setImportSheetOpen(true);
              }}
              style={({ pressed }) => [
                styles.pickerRow,
                {
                  backgroundColor: pressed ? theme.surfaceMuted : theme.surface,
                  borderColor: theme.border,
                },
              ]}
            >
              <View style={styles.pickerLeft}>
                <View
                  style={[
                    styles.pickerIcon,
                    { backgroundColor: theme.actionSoft },
                  ]}
                >
                  <Feather name="upload" size={16} color={theme.actionInk} />
                </View>
                <Text style={[styles.pickerValue, { color: theme.text }]}>
                  {t.importTransactions}
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={theme.textMuted} />
            </Pressable>

            {slipVm && (
              <View
                style={[
                  styles.pickerRow,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    flexDirection: "column",
                    alignItems: "stretch",
                    gap: 8,
                  },
                ]}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                  }}
                >
                  <View style={styles.pickerLeft}>
                    <View
                      style={[
                        styles.pickerIcon,
                        { backgroundColor: theme.actionSoft },
                      ]}
                    >
                      <Feather
                        name="camera"
                        size={16}
                        color={theme.actionInk}
                      />
                    </View>
                    <View>
                      <Text style={[styles.pickerValue, { color: theme.text }]}>
                        {t.slipAi}
                      </Text>
                      <Text
                        style={[styles.hint, { color: theme.textSecondary }]}
                      >
                        {slipVm.consentState === "accepted"
                          ? t.slipStatusOn
                          : slipVm.consentState === "declined"
                            ? t.slipStatusOff
                            : t.slipStatusNotSet}
                      </Text>
                    </View>
                  </View>
                  <AppButton
                    label={t.slipManageAction}
                    variant="outline"
                    size="sm"
                    theme={theme}
                    onPress={slipVm.openConsentSheet}
                  />
                </View>
                <Text style={[styles.hint, { color: theme.textMuted }]}>
                  {t.slipSettingsPoweredBy}
                </Text>
                <View style={{ flexDirection: "row" }}>
                  <AppButton
                    label={t.slipPrivacyNoticeLink}
                    variant="ghost"
                    size="sm"
                    icon="shield"
                    theme={theme}
                    onPress={slipVm.openPrivacyNotice}
                  />
                </View>
              </View>
            )}
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t.screenshotGroupsTitle}
            </Text>
            {groupsVm.error ? (
              <Text style={[styles.hint, { color: theme.expense }]}>
                {groupsVm.error}
              </Text>
            ) : null}
            {groupsVm.groups.length === 0 ? (
              <Text style={[styles.hint, { color: theme.textMuted }]}>
                {t.screenshotGroupsEmpty}
              </Text>
            ) : (
              <View style={{ gap: 10 }}>
                {groupsVm.groups.map((grp) => {
                  const confirming =
                    confirmDeleteGroupId === grp.screenshot_group_id;
                  return (
                    <View
                      key={grp.screenshot_group_id}
                      style={{
                        borderWidth: 1,
                        borderColor: theme.border,
                        borderRadius: 12,
                        padding: 10,
                        gap: 6,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <Text
                          style={[
                            styles.pickerValue,
                            { color: theme.text, flex: 1 },
                          ]}
                        >
                          {`${formatSourceAppLabel(grp.source_app)} · ${t.lineItemsCountTemplate.replace("{n}", String(grp.transaction_count))}`}
                        </Text>
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: "800",
                            color: theme.text,
                            fontVariant: ["tabular-nums"],
                          }}
                        >
                          {formatCurrency(
                            grp.summary_total,
                            grp.currency || settings.currency,
                            settings.language,
                          )}
                        </Text>
                      </View>
                      {confirming ? (
                        <View style={{ gap: 6 }}>
                          <Text
                            style={[
                              styles.hint,
                              { color: theme.textSecondary },
                            ]}
                          >
                            {t.deleteGroupConfirmBody}
                          </Text>
                          <View style={{ flexDirection: "row", gap: 8 }}>
                            <AppButton
                              label={t.cancel}
                              variant="outline"
                              size="sm"
                              theme={theme}
                              onPress={() => setConfirmDeleteGroupId(null)}
                            />
                            <AppButton
                              label={t.delete}
                              variant="danger"
                              size="sm"
                              loading={
                                groupsVm.deletingGroupId ===
                                grp.screenshot_group_id
                              }
                              theme={theme}
                              onPress={() => {
                                void groupsVm
                                  .deleteGroup(
                                    grp.screenshot_group_id,
                                    t.groupTripMirrorBlocked,
                                  )
                                  .then(() => setConfirmDeleteGroupId(null));
                              }}
                            />
                          </View>
                        </View>
                      ) : (
                        <View style={{ flexDirection: "row" }}>
                          <AppButton
                            label={t.deleteGroupAction}
                            variant="dangerSoft"
                            size="sm"
                            icon="trash-2"
                            theme={theme}
                            onPress={() => {
                              groupsVm.clearError();
                              setConfirmDeleteGroupId(grp.screenshot_group_id);
                            }}
                          />
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t.manageSectionTitle}
            </Text>
            <Text style={[styles.hint, { color: theme.textSecondary }]}>
              {isDesktop ? t.recurringSubtitle : t.manageSectionSubtitle}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => navigateAway(onOpenRecurring)}
              style={({ pressed }) => [
                styles.pickerRow,
                {
                  backgroundColor: pressed ? theme.surfaceMuted : theme.surface,
                  borderColor: theme.border,
                },
              ]}
            >
              <View style={styles.pickerLeft}>
                <View
                  style={[
                    styles.pickerIcon,
                    { backgroundColor: theme.actionSoft },
                  ]}
                >
                  <Feather name="repeat" size={16} color={theme.actionInk} />
                </View>
                <Text style={[styles.pickerValue, { color: theme.text }]}>
                  {t.recurringManage}
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={theme.textMuted} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                importVm.reset();
                setImportSheetOpen(true);
              }}
              style={({ pressed }) => [
                styles.pickerRow,
                {
                  backgroundColor: pressed ? theme.surfaceMuted : theme.surface,
                  borderColor: theme.border,
                },
              ]}
            >
              <View style={styles.pickerLeft}>
                <View
                  style={[
                    styles.pickerIcon,
                    { backgroundColor: theme.actionSoft },
                  ]}
                >
                  <Feather name="upload" size={16} color={theme.actionInk} />
                </View>
                <Text style={[styles.pickerValue, { color: theme.text }]}>
                  {t.importTransactions}
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={theme.textMuted} />
            </Pressable>

            {!isDesktop && onOpenAccounts ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => navigateAway(onOpenAccounts)}
                style={({ pressed }) => [
                  styles.pickerRow,
                  {
                    backgroundColor: pressed
                      ? theme.surfaceMuted
                      : theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <View style={styles.pickerLeft}>
                  <View
                    style={[
                      styles.pickerIcon,
                      { backgroundColor: theme.actionSoft },
                    ]}
                  >
                    <Feather
                      name="credit-card"
                      size={16}
                      color={theme.actionInk}
                    />
                  </View>
                  <Text style={[styles.pickerValue, { color: theme.text }]}>
                    {t.accounts}
                  </Text>
                </View>
                <Feather
                  name="chevron-right"
                  size={18}
                  color={theme.textMuted}
                />
              </Pressable>
            ) : null}

            {!isDesktop && onOpenBudgets ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => navigateAway(onOpenBudgets)}
                style={({ pressed }) => [
                  styles.pickerRow,
                  {
                    backgroundColor: pressed
                      ? theme.surfaceMuted
                      : theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <View style={styles.pickerLeft}>
                  <View
                    style={[
                      styles.pickerIcon,
                      { backgroundColor: theme.actionSoft },
                    ]}
                  >
                    <Feather
                      name="pie-chart"
                      size={16}
                      color={theme.actionInk}
                    />
                  </View>
                  <Text style={[styles.pickerValue, { color: theme.text }]}>
                    {t.navBudgets}
                  </Text>
                </View>
                <Feather
                  name="chevron-right"
                  size={18}
                  color={theme.textMuted}
                />
              </Pressable>
            ) : null}

            {!isDesktop && onOpenCategories ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => navigateAway(onOpenCategories)}
                style={({ pressed }) => [
                  styles.pickerRow,
                  {
                    backgroundColor: pressed
                      ? theme.surfaceMuted
                      : theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <View style={styles.pickerLeft}>
                  <View
                    style={[
                      styles.pickerIcon,
                      { backgroundColor: theme.actionSoft },
                    ]}
                  >
                    <Feather name="tag" size={16} color={theme.actionInk} />
                  </View>
                  <Text style={[styles.pickerValue, { color: theme.text }]}>
                    {t.customCategories}
                  </Text>
                </View>
                <Feather
                  name="chevron-right"
                  size={18}
                  color={theme.textMuted}
                />
              </Pressable>
            ) : null}
          </View>

          {lockVm && (
            <AppCard padded theme={theme} style={{ gap: 12 }}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {t.securitySection}
              </Text>
              <Text style={[styles.hint, { color: theme.textSecondary }]}>
                {t.lockModeLabel}
              </Text>
              <View style={styles.chips}>
                {lockModeOptions.map((opt) => (
                  <AppChip
                    key={opt.key}
                    label={opt.label}
                    active={lockVm.lockSettings.mode === opt.key}
                    theme={theme}
                    onPress={() => handleSelectLockMode(opt.key)}
                  />
                ))}
              </View>

              {bioNotice && (
                <Text style={[styles.hint, { color: theme.expense }]}>
                  {bioNotice}
                </Text>
              )}

              {lockVm.lockSettings.mode !== "off" && (
                <View style={{ gap: 10 }}>
                  <AppButton
                    label={`${t.lockAfterLabel}: ${formatLockAfter(lockVm.lockSettings.lockAfterMinutes)}`}
                    icon="clock"
                    variant="outline"
                    fullWidth
                    theme={theme}
                    onPress={() => setLockAfterSheetOpen(true)}
                  />
                  <View style={styles.securityActionsRow}>
                    <AppButton
                      label={t.changePinLabel}
                      icon="key"
                      variant="soft"
                      theme={theme}
                      onPress={() => {
                        lockVm.clearError();
                        setPendingBioTarget(null);
                        setPinSheetMode("change");
                        setPinSheetOpen(true);
                      }}
                      style={{ flex: 1 }}
                    />
                    <AppButton
                      label={t.lockNowLabel}
                      icon="lock"
                      variant="outline"
                      theme={theme}
                      onPress={lockVm.lockNow}
                      style={{ flex: 1 }}
                    />
                  </View>
                </View>
              )}
            </AppCard>
          )}

          <View
            style={[
              styles.card,
              styles.accountCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t.accountSection}
            </Text>
            <View style={styles.accountRow}>
              <View
                style={[styles.avatarWell, { backgroundColor: theme.surface }]}
              >
                <Feather name="user" size={18} color={theme.textSecondary} />
              </View>
              <Text style={[styles.email, { color: theme.text }]}>
                {userEmail}
              </Text>
            </View>
            <AppButton
              label={t.signOut}
              icon="log-out"
              variant="dangerSoft"
              size="md"
              fullWidth
              theme={theme}
              onPress={() => void onSignOut()}
            />
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t.aboutSection}
            </Text>
            <View
              style={[styles.versionRow, { borderBottomColor: theme.border }]}
            >
              <Text
                style={[styles.versionLabel, { color: theme.textSecondary }]}
              >
                {t.appVersionLabel}
              </Text>
              <Text
                style={[
                  styles.versionValue,
                  { color: theme.text, fontVariant: ["tabular-nums"] },
                ]}
              >
                {getAppVersionDisplay()}
              </Text>
            </View>
            <Text style={[styles.pickerValue, { color: theme.text }]}>
              {t.tripsLimitationsTitle}
            </Text>
            <Text style={[styles.hint, { color: theme.textSecondary }]}>
              {t.tripsLimitationsBody}
            </Text>
          </View>
        </>
      )}

      <BottomSheet
        visible={daySheetOpen}
        title={t.pickBillingDay}
        closeLabel={t.cancel}
        theme={theme}
        onClose={() => setDaySheetOpen(false)}
      >
        <Text style={[styles.hint, { color: theme.textSecondary }]}>
          {t.billingCycleHint}
        </Text>
        <View style={styles.dayGrid}>
          {DAY_ROWS.map((row, rowIdx) => (
            <View key={rowIdx} style={styles.dayRow}>
              {row.map((day) => {
                const active = settings.firstDayOfMonth === day;
                return (
                  <Pressable
                    key={day}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      void vm.updateFirstDayOfMonth(day);
                      setDaySheetOpen(false);
                    }}
                    style={[
                      styles.dayCell,
                      {
                        backgroundColor: active ? theme.action : theme.surface,
                        borderColor: active ? theme.action : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayCellText,
                        {
                          color: active ? theme.actionText : theme.text,
                          fontVariant: ["tabular-nums"],
                        },
                      ]}
                    >
                      {day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </BottomSheet>

      {lockVm && (
        <>
          <BottomSheet
            visible={lockAfterSheetOpen}
            title={t.lockAfterLabel}
            closeLabel={t.cancel}
            theme={theme}
            onClose={() => setLockAfterSheetOpen(false)}
          >
            <View style={{ gap: 8 }}>
              {LOCK_AFTER_OPTIONS.map((mins) => (
                <AppButton
                  key={mins}
                  label={formatLockAfter(mins)}
                  variant={
                    lockVm.lockSettings.lockAfterMinutes === mins
                      ? "primary"
                      : "outline"
                  }
                  fullWidth
                  theme={theme}
                  onPress={() => {
                    void lockVm.setLockAfterMinutes(mins);
                    setLockAfterSheetOpen(false);
                  }}
                />
              ))}
            </View>
          </BottomSheet>

          <PinSetupSheet
            visible={pinSheetOpen}
            mode={pinSheetMode}
            error={lockVm.error}
            theme={theme}
            t={t}
            onClose={() => {
              setPinSheetOpen(false);
              setPendingBioTarget(null);
              lockVm.clearError();
            }}
            onSubmitSet={async (pin) => {
              const ok = await lockVm.enableLock("pin", pin);
              if (ok && pendingBioTarget) {
                setBioSheetOpen(true);
              }
              return ok;
            }}
            onSubmitChange={(oldPin, newPin) =>
              lockVm.changePin(oldPin, newPin)
            }
            onSubmitDisable={(curPin) => lockVm.disableLock(curPin)}
          />

          <BiometricSetupSheet
            visible={bioSheetOpen}
            biometricAvailable={lockVm.biometricAvailable}
            biometricKind={lockVm.biometricKind}
            theme={theme}
            t={t}
            onClose={() => {
              setBioSheetOpen(false);
              setPendingBioTarget(null);
            }}
            onAuthenticateAndEnable={async () => {
              const prompt =
                lockVm.biometricKind === "face"
                  ? t.useFaceId
                  : t.useFingerprint;
              const verified = await lockVm.verifyBiometricPrompt(prompt);
              if (!verified) return false;
              const target = pendingBioTarget ?? "pin_or_biometric";
              return lockVm.enableLock(target);
            }}
          />
        </>
      )}

      <ImportSheet
        visible={importSheetOpen}
        mode="personal"
        vm={importVm}
        accounts={accounts}
        lang={settings.language}
        theme={theme}
        t={t}
        onClose={() => setImportSheetOpen(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, paddingBottom: 32, gap: 14 },
  contentDesktop: { paddingHorizontal: 32, paddingVertical: 24 },
  header: { gap: 4 },
  title: { fontSize: 23, fontWeight: "800", letterSpacing: -0.4 },
  subtitle: { fontSize: 14 },
  twoCol: { gap: 14 },
  twoColDesktop: { flexDirection: "row" },
  card: { borderRadius: 16, borderWidth: 1, padding: 18, gap: 12 },
  cardFlex: { flex: 1 },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  hint: { fontSize: 13, lineHeight: 19 },
  segmented: { flexDirection: "row", borderRadius: 12, padding: 4, gap: 4 },
  segBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
    minHeight: 42,
  },
  segText: { fontSize: 13, fontWeight: "700" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
    minHeight: 40,
    justifyContent: "center",
  },
  chipText: { fontSize: 13, fontWeight: "700" },
  cycleHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cycleTextCol: { flex: 1, gap: 4 },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 52,
  },
  pickerLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  pickerIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  pickerValue: { fontSize: 15, fontWeight: "700" },
  dayGrid: { gap: 8 },
  dayRow: { flexDirection: "row", gap: 8 },
  dayCell: {
    flex: 1,
    aspectRatio: 1,
    maxHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  dayCellText: { fontSize: 15, fontWeight: "700" },
  accountCard: { gap: 8 },
  accountRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatarWell: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  email: { fontSize: 14, fontWeight: "600", flex: 1 },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    paddingVertical: 12,
    minHeight: 46,
    marginTop: 4,
  },
  signOutText: { fontSize: 14, fontWeight: "700" },
  securityActionsRow: { flexDirection: "row", gap: 8 },
  versionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  versionLabel: { fontSize: 14, fontWeight: "600" },
  versionValue: { fontSize: 14, fontWeight: "700" },
});
